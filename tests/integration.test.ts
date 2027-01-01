import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../apps/api/app";
import { defaults } from "../packages/contracts/index";
const base = "/experiments";
const headers = { host: "127.0.0.1:4000" };
function requests({ api }: Awaited<ReturnType<typeof createApp>>) {
  return (path: string, payload?: object) =>
    api.inject({
      url: "/v1" + path,
      headers,
      method: payload ? "POST" : "GET",
      payload,
    });
}
test("API, fault recovery, stream, persistence, comparison, export and removal", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "systemlabtest"));
  const file = join(dir, "runs.db");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const app = await createApp({ file, tick: 25 });
  t.after(() => app.api.close());
  const call = requests(app);
  assert.equal((await call("/labs")).json().length, 100);
  assert.equal((await call("/labs/25")).json().id, 25);
  assert.ok((await call("/openapi.json")).json().paths["/v1/experiments"]);
  assert.equal((await call("/datasets", defaults)).json().preview.length, 5);
  const code =
    "function route(customerId: bigint, shardCount: number): number {return Number(customerId % BigInt(shardCount));}";
  assert.equal(
    (await call("/challenges/25/submissions", { code })).json().passed,
    true,
  );
  const cfg = { ...defaults, duration: 6, router: code, shards: 2 };
  const first = (await call(base, cfg)).json();
  assert.ok(first.id, JSON.stringify(first));
  const id = base + "/" + first.id;
  assert.equal((await call(base, cfg)).statusCode, 409);
  assert.equal((await call(id + "/faults", { shard: 2 })).statusCode, 400);
  assert.equal((await call(id + "/faults", { shard: 0 })).statusCode, 200);
  const stream = await call(id + "/events");
  assert.match(stream.body, /"down":0/);
  assert.match(stream.body, /"status":"completed"/);
  const result = (await call(id)).json();
  assert.equal(result.recoveryMs, 3000);
  assert.ok(result.summary.failed > 0 && result.summary.success > 0);
  assert.equal(result.correct, undefined);
  assert.match((await call(id + "/export?format=csv")).body, /simulation/);
  const b = (await call(base, { ...cfg, shards: 1, trials: 2 })).json();
  await app.engine.current?.finished;
  const diff = (await call("/comparisons", { ids: [first.id, b.id] })).json();
  assert.deepEqual(diff.changed, ["shards", "trials"]);
  assert.deepEqual(diff.runs[1].trials[0], diff.runs[1].trials[1]);
  await app.api.close();
  const restart = await createApp({ file });
  t.after(() => restart.api.close());
  assert.deepEqual((await requests(restart)(id)).json(), result);
  assert.equal(
    (await restart.api.inject({ url: "/v1" + id, method: "DELETE", headers }))
      .statusCode,
    200,
  );
  assert.equal((await requests(restart)(id)).statusCode, 404);
});
test("cancel and fail closed on unsafe or unsupported requests", async (t) => {
  const app = await createApp();
  t.after(() => app.api.close());
  const call = requests(app);
  const run = (await call(base, defaults)).json();
  const id = base + "/" + run.id;
  await call(id + "/cancel", {});
  await app.engine.current?.finished;
  assert.equal((await call(id)).json().status, "cancelled");
  assert.equal(
    (await call(base, { ...defaults, target: "external" })).statusCode,
    400,
  );
  assert.equal(
    (await call(base, { ...defaults, mode: "live", shards: 8 })).statusCode,
    400,
  );
  assert.equal(
    (
      await app.api.inject({
        url: "/v1/labs",
        headers: { ...headers, origin: "https://invalid.invalid" },
      })
    ).statusCode,
    403,
  );
});
