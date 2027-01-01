import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { live, preflight, resources, verify } from "../apps/runner/live";
import { compose } from "../infra/compose";
import { defaults, type Config, type Run } from "../packages/contracts/index";
import { order, request } from "../services/ecommerce/generator";

const config: Config = {
  ...defaults,
  mode: "live",
  cache: true,
  shards: 2,
  partition: true,
};
test("compose isolates workload and allocates fixed database budget", () => {
  for (const shards of [1, 2, 4]) {
    const spec = compose(
      { ...config, shards, router: "$SECRET" },
      "abc",
      "sltrialabc",
    );
    assert.ok(spec.networks.default.internal);
    assert.doesNotMatch(JSON.stringify(spec), /SECRET|ports|docker\.sock/);
    const db = Object.entries(spec.services).filter(([k]) =>
      k.startsWith("db"),
    );
    assert.equal(db.length, shards);
    assert.equal(
      db.reduce((n, [, s]) => n + (s as { cpus: number }).cpus, 0),
      1,
    );
    assert.equal(
      db.reduce(
        (n, [, s]) => n + parseInt((s as { mem_limit: string }).mem_limit),
        0,
      ),
      1024,
    );
    execFileSync(
      "docker",
      [
        "compose",
        "--profile",
        "load",
        "-p",
        "sltrialabc",
        "-f",
        "-",
        "config",
        "--quiet",
      ],
      { input: JSON.stringify(spec) },
    );
  }
});

test("commerce bundles for Alpine, k6 uses a fixed internal endpoint", async () => {
  const result = await build({
    entryPoints: ["services/ecommerce/shop.ts"],
    bundle: true,
    platform: "node",
    target: "node24",
    write: false,
    external: ["pg-native"],
  });
  assert.ok(result.outputFiles[0].contents.length);
  const script = readFileSync("benchmarks/workload.js", "utf8");
  assert.deepEqual(script.match(/https?:\/\/[^'"]+/g), [
    "http://shop:8080/request/",
  ]);
  assert.match(script, /maxRedirects:\s*0/);
  execFileSync(process.execPath, ["--check", "benchmarks/workload.js"]);
});

test("offline database audit rejects lost, wrong and unacknowledged writes", () => {
  const c = { ...config, orders: 99, reads: 0 };
  const points = [0, 1, 2].map((index) => ({
    index,
    ok: true,
    ms: 1,
    cache: "write",
  }));
  const rows = [0, 1].map((n) => {
    const writes = points
      .map(({ index }) => ({ ...request(c, index), id: c.orders + index + 1 }))
      .filter((w) => w.customer % 2 === n);
    const orders =
      writes.length +
      Array.from({ length: c.orders }, (_, i) => order(c, i + 1)).filter(
        (o) => o.customer % 2 === n,
      ).length;
    return {
      orders,
      unique_ids: orders,
      customers: 500,
      products: c.products,
      bad: 0,
      writes,
    };
  });
  assert.ok(verify(c, rows, points));
  assert.ok(!verify(c, rows, points.slice(1)));
  rows[0].writes[0].product++;
  assert.ok(!verify(c, rows, points));
  rows[0].writes.pop();
  assert.ok(!verify(c, rows, points));
});

test("resource parser preserves decimal I/O units and binary memory units", () => {
  const row = JSON.stringify({
    CPUPerc: "12.5%",
    MemUsage: "1.5MiB / 1GiB",
    BlockIO: "1kB / 1MB",
    NetIO: "0B / 10B",
  });
  assert.deepEqual(resources(row + "\n" + row), {
    cpu: 25,
    memory: 3,
    diskBytes: 2002000,
    networkBytes: 20,
  });
});
test("local limits reject excessive traffic before invoking Docker", async () => {
  await assert.rejects(preflight({ ...config, rps: 201 }), /local limits/);
});
test(
  "real baseline, partitioning, sharding, cache, outage, recovery and audit",
  { skip: process.env.LIVE_TEST !== "1" },
  async () => {
    for (const [i, c] of [
      { ...config, shards: 1, partition: false, cache: false },
      { ...config, shards: 1, cache: false },
      { ...config, partition: false, cache: false },
      { ...config, cache: false },
      config,
      config,
    ].entries()) {
      const state: Partial<Run> = {};
      let inject = i === 5;
      await live({
        id: "check",
        config: { ...c, duration: 12, active: 5, warmup: 2 },
        signal: AbortSignal.timeout(480000),
        emit: (delta) => {
          Object.assign(state, delta);
        },
        fault: () => {
          if (!inject) return null;
          inject = false;
          return 1;
        },
      });
      assert.ok(state.correct);
      assert.ok(state.summary?.success);
      assert.match(state.plan ?? "", c.partition ? /orders_12/ : /orders/);
      assert.ok(state.summary.memory);
      if (c.cache) assert.ok(state.summary.hitRate);
      if (i === 5) {
        assert.ok(state.recoveryMs);
        assert.ok(state.summary.failed);
      } else assert.equal(state.summary.failed, 0);
    }
  },
);
