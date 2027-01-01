import { readFile } from "node:fs/promises";
import pg from "pg";

export const secretPath = new URL(
  "../../.systemlab/dataset-password",
  import.meta.url,
);
export const productCount = 10000;
export const maxUsers = 10000000;
export const batchSize = 50000;
export type DatasetStatus = {
  ready: boolean;
  users: number;
  orders: number;
  products: number;
  verifiedAt?: string;
  reason?: string;
};
export function parseSize(raw: string) {
  const parts = /^([1-9][0-9]*)([mk]?)$/i.exec(raw);
  if (!parts) throw Error("Specify a customer count such as 1M or 2M.");
  const n =
    Number(parts[1]) *
    (parts[2].toUpperCase() === "M" ? 1000000 : parts[2] ? 1000 : 1);
  if (!Number.isSafeInteger(n) || n > maxUsers)
    throw Error("Choose between 1 and 10,000,000 customers.");
  return n;
}

// Fixed local endpoint. No learner-supplied connection strings or SQL.
export async function connectDataset(readOnly = true) {
  const password = (await readFile(secretPath, "utf8")).trim();
  const client = new pg.Client({
    host: "127.0.0.1",
    port: 55433,
    user: "labseed",
    database: "labstore",
    password,
    application_name: "systemlab-dataset",
    connectionTimeoutMillis: readOnly ? 450 : 5000,
    options: readOnly ? "-c default_transaction_read_only=on" : undefined,
    statement_timeout: readOnly ? 900 : 300000,
    query_timeout: readOnly ? 1200 : 310000,
  });
  client.on("error", () => {
    /* The outstanding query or the next one rejects. */
  });
  await client.connect();
  return client;
}

async function readStatus(client: pg.Client): Promise<DatasetStatus> {
  const {
    rows: [row],
  } = await client.query(
    "SELECT users, orders, products, verified_at FROM dataset_audit WHERE singleton",
  );
  if (!row?.verified_at)
    return {
      ready: false,
      users: 0,
      orders: 0,
      products: 0,
      reason: "Data is unverified. Finish the seed command, then refresh.",
    };
  return {
    ready: true,
    users: row.users,
    orders: row.orders,
    products: row.products,
    verifiedAt: row.verified_at.toISOString(),
  };
}

export async function status(): Promise<DatasetStatus> {
  let client: pg.Client | undefined;
  try {
    client = await connectDataset();
    return await readStatus(client);
  } catch {
    return {
      ready: false,
      users: 0,
      orders: 0,
      products: 0,
      reason:
        "No verified local dataset available. Start Docker and run the seed command.",
    };
  } finally {
    await client?.end();
  }
}

const customerSQL = `SELECT c.name, o.id, p.title AS product, o.amount,
 to_char(o.placed,'YYYY-MM-DD') AS placed
 FROM customers c JOIN orders o ON o.customer_id=c.id
 JOIN products p ON p.id=o.product_id
 WHERE c.id=$1 ORDER BY o.placed DESC, o.id DESC LIMIT 10`;
type Item = { id: number; product: string; amount: number; placed: string };
export async function lookup(customer: number) {
  if (!Number.isSafeInteger(customer) || customer < 1 || customer > maxUsers)
    throw Error("Invalid customer ID.");
  const client = await connectDataset().catch(() => {
    throw Error("Dataset database is offline.");
  });
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const { users, verifiedAt } = await readStatus(client);
    if (!verifiedAt || customer > users)
      throw Error("Choose a customer in the verified dataset.");
    const start = performance.now();
    const { rows } = await client.query<Item & { name: string }>(customerSQL, [
      customer,
    ]);
    const elapsedMs = Number((performance.now() - start).toFixed(3));
    if (!rows.length)
      throw Error("Customer has no orders. Verify the dataset.");
    const explained = await client.query(
      "EXPLAIN (ANALYZE, BUFFERS) " + customerSQL,
      [customer],
    );
    await client.query("COMMIT");
    return {
      customer,
      users,
      verifiedAt,
      name: rows[0].name,
      orders: rows.map(({ id, product, amount, placed }) => ({
        id,
        product,
        amount,
        placed,
      })),
      elapsedMs,
      plan: explained.rows.map((r) => r["QUERY PLAN"]).join("\n"),
    };
  } finally {
    await client.end();
  }
}
