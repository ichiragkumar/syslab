import test from "node:test";
import assert from "node:assert/strict";
import { assess, routingTable } from "../apps/workers/challenge.ts";

const fn = (expr: string) =>
  `function route(customerId: bigint, shardCount: number): number { return ${expr}; }`;
const solution = fn("Number(customerId % BigInt(shardCount))");

test("valid arithmetic handles large IDs, boundaries and non-powers of two", async () => {
  const result = await assess(solution);
  assert.ok(result.passed);
  assert.ok(result.tests.length >= 6);
  const alternative = fn(
    "Number(customerId - customerId / BigInt(shardCount) * BigInt(shardCount)) + 0",
  );
  assert.ok((await assess(alternative)).passed);
  assert.deepEqual(await routingTable(solution, 7, 3), [1, 2, 0, 1, 2, 0, 1]);
});

test("detects lossy coercion and incorrect result types", async () => {
  const lossy = await assess(fn("Number(customerId) % shardCount"));
  assert.ok(lossy.tests.some((t) => !t.passed && t.name.includes("Large")));
  for (const expr of [
    "customerId % BigInt(shardCount)",
    "customerId % shardCount",
    "Number(customerId / 0n)",
    "1 / 0",
    "0",
  ]) {
    assert.equal((await assess(fn(expr))).passed, false);
  }
});

test("rejects calls outside the grammar, extra statements and excessive nesting", async () => {
  for (const code of [
    fn("process.exit(0)"),
    fn("0; return 2"),
    fn("Number(customerId.toString())"),
    solution + "; while(true){}",
    fn("(".repeat(40) + "0" + ")".repeat(40)),
    fn("0+".repeat(200) + "0"),
    fn("shardCount++"),
    fn("1--1"),
  ]) {
    const result = await assess(code);
    assert.equal(result.passed, false);
    assert.match(result.tests[0].name, /single route/);
  }
  await assert.rejects(assess("a".repeat(2049)), /2048/);
});

test("validates every dataset row even when the small assessment passes", async () => {
  const incomplete = fn(
    "Number(customerId % BigInt(shardCount)) + (shardCount-1)*(shardCount-3)*(shardCount-4)*(shardCount-7)*(shardCount-8)",
  );
  assert.ok((await assess(incomplete)).passed);
  await assert.rejects(routingTable(incomplete, 10, 2), /did not pass/);
  for (const [count, shards] of [
    [0, 1],
    [1.5, 1],
    [100001, 1],
    [10, 0],
    [10, 9],
    [10, NaN],
  ]) {
    await assert.rejects(routingTable(solution, count, shards), /customers/);
  }
  const table = await routingTable(solution, 100000, 8);
  assert.equal(table.length, 100000);
  assert.ok(table.every((v, i) => v === (i + 1) % 8));
});

test("bounds simultaneous work and frees slots after completion", async () => {
  const first = assess(solution);
  const second = assess(solution);
  await assert.rejects(assess(solution), /busy/);
  await Promise.all([first, second]);
  assert.ok((await assess(solution)).passed);
});
