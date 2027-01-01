import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import {
  parseSize,
  connectDataset,
  lookup,
} from "../services/ecommerce/dataset";
import { seed } from "../scripts/seed";

test("customer count includes 1M, 2M and later increments up to 10M", () => {
  assert.equal(parseSize("1M"), 1_000_000);
  assert.equal(parseSize("2m"), 2_000_000);
  assert.equal(parseSize("3500K"), 3_500_000);
  assert.equal(parseSize("10M"), 10_000_000);
  assert.equal(parseSize("37"), 37);
  for (const s of [
    "-1",
    "0",
    "1.5M",
    "1e6",
    "3M --delete",
    "10000001",
    "11M",
    "9007199254740992",
    "1M;",
    "",
  ])
    assert.throws(() => parseSize(s));
});

test("lookup rejects invalid identifiers without contacting a server", async () => {
  for (const n of [Infinity, NaN, -1, 0, 1.1, 10000001])
    await assert.rejects(lookup(n), /Invalid customer/);
});

test("store retains its own data volume and only publishes on loopback", () => {
  const spec = readFileSync("infra/dataset.yml", "utf8");
  assert.ok(spec.includes("127.0.0.1:55433:5432"));
  assert.ok(spec.includes("catalogue:/var/lib/postgresql/data"));
  assert.ok(spec.includes("POSTGRES_PASSWORD_FILE"));
  assert.doesNotMatch(spec, /docker\.sock|network_mode: host|privileged:/);
});

test(
  "PostgreSQL commits, resumes, grows and verifies without deleting a larger dataset",
  { skip: process.env.LIVE_SEED_TEST !== "1" },
  async () => {
    const db = await connectDataset(false);
    const scope = "seedtest_" + randomBytes(10).toString("hex");
    try {
      await db.query("CREATE SCHEMA " + scope);
      await db.query("SET search_path TO " + scope);
      await assert.rejects(
        seed(db, 50002, () => {
          throw Error("interrupted");
        }),
        /interrupted/,
      );
      assert.equal(
        (await db.query("SELECT verified_at FROM dataset_audit")).rows[0]
          .verified_at,
        null,
      );
      const first = await seed(db, 50002);
      assert.equal(first.users, 50002);
      assert.equal(first.orders, 100004);
      assert.equal(first.products, 10000);
      const old = await db.query(
        "SELECT * FROM orders WHERE customer_id=123 ORDER BY id",
      );
      assert.equal(old.rowCount, 2);
      const next = await seed(db, 100000);
      assert.equal(next.users, 100000);
      assert.equal(next.orders, 200000);
      assert.deepEqual(
        (
          await db.query(
            "SELECT * FROM orders WHERE customer_id=123 ORDER BY id",
          )
        ).rows,
        old.rows,
      );
      assert.equal((await seed(db, 50002)).users, 100000);
      assert.equal((await seed(db, null)).orders, 200000);
      await db.query("DELETE FROM orders WHERE id=1");
      assert.equal(
        (await db.query("SELECT verified_at FROM dataset_audit")).rows[0]
          .verified_at,
        null,
      );
      await assert.rejects(seed(db, null), /inconsistent/);
    } finally {
      try {
        await db.query("DROP SCHEMA IF EXISTS " + scope + " CASCADE");
      } finally {
        await db.end();
      }
    }
  },
);
