import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type pg from "pg";
import {
  batchSize,
  connectDataset,
  maxUsers,
  parseSize,
  productCount,
  secretPath,
} from "../services/ecommerce/dataset";

const schema = `
CREATE TABLE IF NOT EXISTS dataset_audit(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 users integer NOT NULL, orders integer NOT NULL, products integer NOT NULL, verified_at timestamptz
);
CREATE TABLE IF NOT EXISTS customers(id integer PRIMARY KEY CHECK(id>0),name text NOT NULL);
CREATE TABLE IF NOT EXISTS products(id integer PRIMARY KEY CHECK(id>0),title text NOT NULL,price integer NOT NULL CHECK(price>0));
CREATE TABLE IF NOT EXISTS orders(
 id integer PRIMARY KEY CHECK(id>0),customer_id integer NOT NULL REFERENCES customers(id),
 product_id integer NOT NULL REFERENCES products(id),amount integer NOT NULL CHECK(amount>0),placed date NOT NULL,
 CHECK(customer_id=(id+1)/2)
);
CREATE INDEX IF NOT EXISTS orders_customer_date ON orders(customer_id,placed DESC,id DESC);
CREATE OR REPLACE FUNCTION invalidate_dataset() RETURNS trigger LANGUAGE plpgsql AS $body$
 BEGIN
  UPDATE dataset_audit SET verified_at=NULL WHERE verified_at IS NOT NULL;
  RETURN NULL;
 END;
$body$;
CREATE OR REPLACE TRIGGER customers_changed AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON customers
 FOR EACH STATEMENT EXECUTE FUNCTION invalidate_dataset();
CREATE OR REPLACE TRIGGER products_changed AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON products
 FOR EACH STATEMENT EXECUTE FUNCTION invalidate_dataset();
CREATE OR REPLACE TRIGGER orders_changed AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON orders
 FOR EACH STATEMENT EXECUTE FUNCTION invalidate_dataset();
`;

// count(), max(id), positive unique integer IDs and the per-order CHECK
// prove that every customer owns their two expected distinct order IDs.
async function counts(client: pg.Client) {
  const {
    rows: [row],
  } = await client.query(`SELECT
 (SELECT count(*)::integer FROM customers) AS users,
 (SELECT count(*)::integer FROM orders) AS orders,
 (SELECT count(*)::integer FROM products) AS products,
 coalesce((SELECT max(id) FROM customers),0) AS last_user,
 coalesce((SELECT max(id) FROM orders),0) AS last_order,
 coalesce((SELECT max(id) FROM products),0) AS last_product`);
  if (
    row.last_user !== row.users ||
    row.orders !== 2 * row.users ||
    row.last_order !== row.orders ||
    row.last_product !== productCount ||
    row.products !== productCount
  )
    throw Error(
      "The stored IDs or counts are inconsistent. Existing rows have been preserved.",
    );
  return row.users as number;
}

export async function seed(
  client: pg.Client,
  target: number | null,
  progress: (n: number) => void = () => {},
) {
  if (
    target !== null &&
    (!Number.isSafeInteger(target) || target < 1 || target > maxUsers)
  )
    throw Error("Invalid customer target.");
  const lock = await client.query(
    "SELECT pg_try_advisory_lock(751022705) AS acquired",
  );
  if (!lock.rows[0].acquired)
    throw Error("Another seed or verification is running.");
  try {
    if (target !== null) {
      await client.query(schema);
      await client.query(
        `INSERT INTO products SELECT n,'Product '||n,100+((n*71+42)%9900)
      FROM generate_series(1,$1::int) n ON CONFLICT DO NOTHING`,
        [productCount],
      );
    }
    await client.query(`INSERT INTO dataset_audit(users,orders,products) VALUES(0,0,0)
   ON CONFLICT(singleton) DO UPDATE SET verified_at=NULL`);
    const existing = await counts(client);
    const total = Math.max(existing, target ?? 0);
    if (!total) throw Error("Run npm run db:seed -- 1M before verification.");
    for (let cursor = existing; cursor < total; cursor += batchSize) {
      const end = Math.min(cursor + batchSize, total);
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO customers SELECT n,'Customer '||n FROM generate_series($1::integer,$2::integer) n`,
        [cursor + 1, end],
      );
      await client.query(
        `INSERT INTO orders(id,customer_id,product_id,amount,placed)
    SELECT n,(n+1)/2,p.id,p.price,DATE '2025-01-01'+((n::bigint*131+42)%365)::integer
    FROM generate_series($1::integer,$2::integer) n
    JOIN products p ON p.id=1+((n::bigint*7879+42)%$3::integer)`,
        [cursor * 2 + 1, end * 2, productCount],
      );
      await client.query("COMMIT");
      progress(end);
    }
    if (total > existing)
      await client.query("ANALYZE customers; ANALYZE products; ANALYZE orders");
    await client.query("BEGIN");
    await client.query("LOCK TABLE customers,orders,products IN SHARE MODE");
    const actual = await counts(client);
    if (total !== actual)
      throw Error("Stored row counts differ from the requested size.");
    const {
      rows: [result],
    } = await client.query(
      `UPDATE dataset_audit
      SET users=$1::int,orders=$1::int*2,products=$2,verified_at=clock_timestamp()
      WHERE singleton RETURNING users,orders,products,verified_at AS "verifiedAt"`,
      [actual, productCount],
    );
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await client.query("SELECT pg_advisory_unlock(751022705)");
  }
}

async function main() {
  if (process.argv.length !== 3)
    throw Error("Usage: npm run db:seed -- 1M | 2M | verify");
  const target =
    process.argv[2] === "verify" ? null : parseSize(process.argv[2]);
  const root = fileURLToPath(new URL("../", import.meta.url));
  await mkdir(new URL("./", secretPath), { recursive: true, mode: 0o700 });
  await writeFile(secretPath, randomBytes(32).toString("hex"), {
    flag: "wx",
    mode: 0o600,
  }).catch((e) => {
    if (e.code !== "EEXIST") throw e;
  });
  execFileSync(
    "docker",
    ["compose", "-f", "infra/dataset.yml", "up", "-d", "--wait", "store"],
    { cwd: root, stdio: "inherit" },
  );
  const db = await connectDataset(false);
  try {
    const record = await seed(db, target, (n) =>
      console.log("Committed " + n.toLocaleString("en-US") + " customers"),
    );
    if (target !== null && record.users > target)
      console.log(
        "Already larger than the target. Existing customers retained.",
      );
    console.log("Verified PostgreSQL row counts", record);
  } finally {
    await db.end();
  }
}
if (import.meta.main)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
