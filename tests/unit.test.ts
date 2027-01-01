import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import catalogue from "../packages/contracts/catalogue.json" with { type: "json" };
import {
  defaults,
  type Config,
  type Sample,
} from "../packages/contracts/index";
import { simulate } from "../packages/simulator/index";
import { manifest, validate } from "../packages/lab-sdk/index";
import { request } from "../services/ecommerce/generator";
test("100 independently specified labs in prerequisite order", () => {
  assert.equal(catalogue.length, 100);
  for (const [i, lab] of catalogue.entries()) {
    assert.equal(lab.id, i + 1);
    assert.ok(lab.prerequisites.every((id) => id > 0 && id < lab.id));
    const spec = readFileSync(
      "labs/" + String(i + 1).padStart(3, "0") + ".md",
      "utf8",
    );
    for (const text of [
      lab.title,
      lab.objective,
      lab.failure,
      lab.exercise,
      lab.evidence,
    ])
      assert.ok(spec.includes(text), lab.title);
  }
});
test("bounded controls reject arbitrary hosts, incompatible configs and excessive infrastructure", () => {
  assert.deepEqual(validate(defaults), defaults);
  for (const params of [
    { url: "https://invalid.invalid" },
    { mode: "live", shards: 8 },
    { warmCache: true },
    { active: 1001 },
    { rps: 0 },
    { duration: 121 },
    { mode: "live", users: 100001 },
    { mode: "live", vus: 51 },
  ])
    assert.throws(() => validate({ ...defaults, ...params }));
});
test("separate logical data and workload from topology", () => {
  const a = manifest(defaults),
    b = manifest({ ...defaults, shards: 4, partition: true });
  assert.deepEqual(a, b);
  assert.notEqual(
    a.datasetHash,
    manifest({ ...defaults, seed: 47 }).datasetHash,
  );
  assert.notEqual(
    a.workloadHash,
    manifest({ ...defaults, active: 4 }).workloadHash,
  );
  assert.deepEqual(
    request(defaults, 8),
    request({ ...defaults, cache: true, shards: 4 }, 8),
  );
});
async function model(changes: Partial<Config> = {}) {
  const values: Sample[] = [];
  await simulate(
    {
      id: "test",
      config: { ...defaults, duration: 5, ...changes },
      signal: new AbortController().signal,
      fault: () => null,
      emit: (_, sample) => {
        if (sample) values.push(sample);
      },
    },
    0,
  );
  return values;
}
test("repeatable model, no assumption of speedup for fanout", async () => {
  const base = await model({ aggregate: true });
  assert.deepEqual(base, await model({ aggregate: true }));
  const fan = await model({ aggregate: true, shards: 8 });
  assert.ok(
    fan[4].shardRequests.reduce((a, b) => a + b) > base[4].shardRequests[0],
  );
  const saturated = await model({
    orders: 100000000,
    index: false,
    rps: 1000,
    vus: 1,
  });
  assert.ok(saturated[4].dropped > 0);
});
