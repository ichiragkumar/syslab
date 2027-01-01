import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  grow,
  localLookup,
  localStatus,
} from "../services/ecommerce/local-store";

test("SQLite local store seeds, grows additively, verifies, and serves indexed lookups", () => {
  const dir = mkdtempSync(join(tmpdir(), "systemlab-local-"));
  const file = join(dir, "store.db");
  try {
    const empty = localStatus(file);
    assert.equal(empty.ready, false);
    assert.equal(empty.users, 0);

    const first = grow(500, file);
    assert.equal(first.users, 500);
    assert.equal(first.orders, 1000);
    assert.equal(first.products, 10000);

    const customerBefore = localLookup(42, file);
    assert.equal(customerBefore.customer, 42);
    assert.equal(customerBefore.name, "Customer 42");
    assert.equal(customerBefore.orders.length, 2);
    assert.match(customerBefore.plan, /orders_customer_date/);

    const grown = grow(1200, file);
    assert.equal(grown.users, 1200);
    assert.equal(grown.orders, 2400);

    const customerAfter = localLookup(42, file);
    assert.deepEqual(customerAfter.orders, customerBefore.orders);

    const kept = grow(500, file);
    assert.equal(kept.users, 1200);

    const verified = grow(null, file);
    assert.equal(verified.users, 1200);
    assert.equal(verified.orders, 2400);

    const status = localStatus(file);
    assert.equal(status.ready, true);
    assert.deepEqual(status.sizes, [500, 1200]);

    const lateCustomer = localLookup(1200, file);
    assert.equal(lateCustomer.orders.length, 2);

    assert.throws(() => localLookup(1201, file), /outside verified range/);
    assert.throws(() => localLookup(0, file), /Invalid customer ID/);
    assert.throws(() => grow(0, file), /Invalid customer target/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
