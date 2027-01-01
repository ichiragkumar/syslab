import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { Pool } from "pg";
import { Redis } from "ioredis";
import type { Config } from "../../packages/contracts/index";
import { order, request } from "./generator";

const c = JSON.parse(process.env.CONFIG!) as Config;
const db = Array.from({ length: c.shards }, (_, shard) => {
  const pool = new Pool({
    host: "db" + shard,
    user: "postgres",
    password: process.env.DB_PASS,
    database: "postgres",
    max: 12 / c.shards,
    connectionTimeoutMillis: 1000,
    statement_timeout: 30000,
    query_timeout: 32000,
  });
  pool.on("error", (e) => console.warn("Pool disconnected", e.message));
  return pool;
});
const cache = c.cache
  ? new Redis({ host: "cache", maxRetriesPerRequest: 1, commandTimeout: 500 })
  : null;
const versions = new Map<number, number>();
const invalidation = (key: number) =>
  versions.set(key, 1 + (versions.get(key) ?? 0));
const readSQL = `SELECT count(*)::int AS purchases, coalesce(sum(amount),0)::bigint AS total
 FROM orders WHERE placed >= DATE '2025-12-01' ${c.aggregate ? "" : "AND customer=$1"}`;
const params = (id: number) => (c.aggregate ? [] : [id]);
const routes: number[] | null = JSON.parse(
  readFileSync("/routes.json", "utf8"),
);
const shardOf = (id: number) => routes?.[id - 1] ?? id % c.shards;

async function init(pool: Pool, shard: number) {
  await pool.query(`
    CREATE TABLE customers(id int PRIMARY KEY, name text NOT NULL);
    CREATE TABLE products(id int PRIMARY KEY, title text NOT NULL, price int NOT NULL CHECK(price>0));
    CREATE TABLE inventory(product int PRIMARY KEY REFERENCES products, available int NOT NULL CHECK(available>=0));
    CREATE TABLE carts(id int PRIMARY KEY, customer int NOT NULL REFERENCES customers, product int NOT NULL REFERENCES products, checked_out boolean NOT NULL DEFAULT false);
    CREATE TABLE orders(id int, customer int REFERENCES customers, product int REFERENCES products,
      amount int NOT NULL CHECK(amount>0), placed date NOT NULL, PRIMARY KEY(id,placed))
      ${c.partition ? "PARTITION BY RANGE(placed)" : ""};`);
  if (c.partition) {
    const date = (m: number) =>
      new Date(Date.UTC(2025, m, 1)).toISOString().slice(0, 10);
    for (let m = 0; m < 12; m++)
      await pool.query(`CREATE TABLE orders_${m + 1} PARTITION OF orders
      FOR VALUES FROM ('${date(m)}') TO ('${date(m + 1)}')`);
  }
  await pool.query(
    `INSERT INTO customers SELECT id, 'Customer '||id FROM generate_series(1,$1::int) id WHERE id % $2=$3`,
    [c.users, c.shards, shard],
  );
  await pool.query(
    `INSERT INTO products SELECT id, 'Product '||id, 100 + abs((id*71::bigint+$2::bigint)%9900)
    FROM generate_series(1,$1::int) id`,
    [c.products, c.seed],
  );
  // Each shard has a local fulfillment allocation. The aggregate opening
  // stock stays fixed across topologies. Historical orders predate this stock.
  await pool.query("INSERT INTO inventory SELECT id, $1::int FROM products", [
    100000 / c.shards,
  ]);
  for (let start = 1; start <= c.orders; start += 8000) {
    const chunk = [];
    for (let id = start; id < start + 8000 && id <= c.orders; id++) {
      const row = order(c, id);
      if (shardOf(row.customer) === shard) chunk.push(row);
    }
    if (chunk.length)
      await pool.query(
        `INSERT INTO orders
      SELECT r.id,r.customer,r.product,p.price,DATE '2025-01-01'+r.day
      FROM json_to_recordset($1::json) r(id int,customer int,product int,day int)
      JOIN products p ON p.id=r.product`,
        [JSON.stringify(chunk)],
      );
  }
  await pool.query(`CREATE TABLE order_items(
    order_id int, placed date, product int REFERENCES products, quantity int NOT NULL CHECK(quantity>0),
    PRIMARY KEY(order_id,placed,product), FOREIGN KEY(order_id,placed) REFERENCES orders(id,placed));
    INSERT INTO order_items SELECT id,placed,product,1 FROM orders`);
  if (c.index)
    await pool.query(
      "CREATE INDEX orders_customer_date ON orders(customer,placed)",
    );
  await pool.query("ANALYZE orders");
  return (
    await pool.query(
      "EXPLAIN (ANALYZE, BUFFERS) " + readSQL,
      params(shard || c.shards),
    )
  ).rows
    .map((r) => r["QUERY PLAN"])
    .join("\n");
}

// One-item synthetic cart. The operation ID is also the cart and order ID.
// A retry cannot consume a second unit or create a second order.
async function checkout(
  pool: Pool,
  id: number,
  customer: number,
  product: number,
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const cart = await client.query(
      "INSERT INTO carts(id,customer,product) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
      [id, customer, product],
    );
    if (cart.rowCount) {
      const stock = await client.query(
        "UPDATE inventory SET available=available-1 WHERE product=$1 AND available>0",
        [product],
      );
      if (stock.rowCount !== 1) throw Error("Out of stock");
      await client.query(
        `WITH created AS (
        INSERT INTO orders SELECT $1::int,$2::int,id,price,DATE '2025-12-31' FROM products WHERE id=$3 RETURNING id,placed,product
      ) INSERT INTO order_items SELECT id,placed,product,1 FROM created`,
        [id, customer, product],
      );
      await client.query("UPDATE carts SET checked_out=true WHERE id=$1", [id]);
    } else {
      const prior = await client.query(
        "SELECT 1 FROM carts WHERE id=$1 AND customer=$2 AND product=$3 AND checked_out",
        [id, customer, product],
      );
      if (!prior.rowCount) throw Error("Conflicting operation");
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function operation(index: number, warm: boolean) {
  const { customer, write, product } = request(c, index);
  const pool = db[shardOf(customer)];
  if (write && !warm) {
    await checkout(pool, c.orders + index + 1, customer, product);
    // Retire the previous generation even if a read is filling it concurrently.
    invalidation(c.aggregate ? 0 : customer);
    return { body: "ok", status: "write" };
  }
  const key = c.aggregate ? 0 : customer;
  const ref = "orders:" + key + ":" + (versions.get(key) ?? 0);
  const cached = await cache?.get(ref);
  if (cached) return { body: cached, status: "hit" };
  const rows = await Promise.all(
    (c.aggregate ? db : [pool]).map(
      async (p) => (await p.query(readSQL, params(customer))).rows[0],
    ),
  );
  const body = JSON.stringify(
    rows.reduce(
      (a, r) => ({
        purchases: a.purchases + r.purchases,
        total: a.total + Number(r.total),
      }),
      { purchases: 0, total: 0 },
    ),
  );
  await cache?.set(ref, body, "EX", 60);
  return { body, status: cache ? "miss" : "off" };
}

async function audit() {
  return Promise.all(
    db.map(async (pool, shard) => {
      const {
        rows: [counts],
      } = await pool.query(
        `SELECT
      (SELECT count(*)::int FROM customers) customers,
      (SELECT count(*)::int FROM products) products,
      count(*)::int AS orders, count(DISTINCT o.id)::int AS unique_ids,
      (count(*) FILTER(WHERE customer%$1<>$2 OR amount<>p.price OR i.quantity IS DISTINCT FROM 1)
      + (SELECT count(*) FROM inventory v LEFT JOIN
         (SELECT product,count(*) sold FROM carts WHERE checked_out GROUP BY product) s USING(product)
         WHERE v.available + coalesce(s.sold,0) <> $3::int)
      + (SELECT count(*) FROM carts a FULL OUTER JOIN (SELECT * FROM orders WHERE id>$4) b USING(id)
         WHERE a.checked_out IS DISTINCT FROM true OR a.customer IS DISTINCT FROM b.customer OR a.product IS DISTINCT FROM b.product))::int AS bad
      FROM orders o JOIN products p ON o.product=p.id
      LEFT JOIN order_items i ON o.id=i.order_id AND o.placed=i.placed AND o.product=i.product`,
        [c.shards, shard, 100000 / c.shards, c.orders],
      );
      const writes = (
        await pool.query(
          "SELECT id,customer,product FROM orders WHERE id>$1 ORDER BY id",
          [c.orders],
        )
      ).rows;
      return { ...counts, writes };
    }),
  );
}

async function start() {
  const plans = await Promise.all(db.map(init));
  await cache?.ping();
  createServer(async (req, res) => {
    try {
      const path = req.url ?? "";
      const match = /^\/request\/(warm|run)\/(\d+)$/.exec(path);
      if (path === "/ready") res.end("ok");
      else if (path === "/plans") res.end(JSON.stringify(plans));
      else if (path === "/reset") {
        await cache?.flushdb();
        res.end("ok");
      } else if (path === "/audit") res.end(JSON.stringify(await audit()));
      else if (path === "/connections")
        res.end(String(db.reduce((n, p) => n + p.totalCount, 0)));
      else if (match && req.method === "POST") {
        const result = await operation(Number(match[2]), match[1] === "warm");
        res.setHeader("X-Cache", result.status);
        res.end(result.body);
      } else {
        res.statusCode = 404;
        res.end();
      }
    } catch (e) {
      res.statusCode = 503;
      res.end(e instanceof Error ? e.message : "Service unavailable");
    }
  }).listen(8080);
}
start().catch((e) => {
  console.error(e);
  process.exit(1);
});
