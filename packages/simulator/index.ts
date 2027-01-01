import { setTimeout as wait } from "node:timers/promises";
import { request, mix } from "../../services/ecommerce/generator";
import { record } from "../telemetry/index";
import type { Context, Sample, Trace } from "../contracts/index";

// Discrete-event teaching model. Service times are assumptions in milliseconds.
// Each shard serializes work. VUs bound overlap. No clock time enters the model.
export async function simulate(
  { config: c, emit, signal, fault, routes }: Context,
  tick = 500,
) {
  const queues = Array<number>(c.shards).fill(0),
    workers = Array<number>(c.vus).fill(0);
  const cache = new Map<number, number>(),
    shardRequests = queues.slice();
  const traces: Trace[] = [];
  const latencies: number[] = [];
  let dropped = 0,
    success = 0,
    failed = 0,
    reads = 0,
    hits = 0,
    busy = 0,
    i = 0,
    down: number | null = null,
    restore = 0;
  const size = c.orders / c.shards / (c.partition ? 12 : 1);
  const readCost = c.index ? 1 + 0.12 * Math.log2(1 + size) : 1 + size * 0.0015;
  const model =
    "Model v1 • serial shard queues, 0.6 ms cache, 2 s timeout cap, 5 s TTL. No infrastructure measurements.";
  emit(
    {
      phase: "Measuring",
      meta: { model },
      plan:
        "Model assumption • " +
        (c.index ? "index lookup" : "sequential scan") +
        (c.partition ? " on one monthly partition" : " on all dates"),
    },
    undefined,
    model,
  );
  if (c.cache && c.warmCache)
    for (let n = 0; n < Math.min(10000, c.warmup * c.rps); n++)
      cache.set(c.aggregate ? 0 : request(c, n).customer, 5000);
  for (let second = 1; second <= c.duration; second++) {
    await wait(tick, undefined, { signal });
    if (down !== null && second === restore) {
      down = null;
      emit(
        { down, recoveryMs: 3000 },
        undefined,
        "Model • shard restored after three simulated seconds",
      );
    }
    const f = fault();
    if (f !== null && down === null) {
      down = f;
      restore = second + 3;
      emit({ down }, undefined, "Model • shard " + f + " unavailable");
    }
    const ramp = (t: number) =>
      t < c.duration / 2
        ? (2 * t * t) / c.duration
        : c.duration - (2 * (c.duration - t) ** 2) / c.duration;
    const count =
      c.pattern === "burst"
        ? Math.round(c.rps * ramp(second)) -
          Math.round(c.rps * ramp(second - 1))
        : c.rps;
    const before = success + failed;
    for (let n = 0; n < count; n++, i++) {
      const time = 1000 * (second - 1 + n / count),
        worker = workers.findIndex((t) => t <= time);
      if (worker < 0) {
        dropped++;
        continue;
      }
      const { customer, write } = request(c, i),
        owner = routes?.[customer - 1] ?? customer % c.shards;
      const fanout = !write && c.aggregate;
      const key = fanout ? 0 : customer;
      let latency = 0.8 + (mix(c.seed, i, 9) % 100) / 100 + c.shards * 0.07;
      if (!write) reads++;
      const hit = c.cache && !write && (cache.get(key) ?? -1) > time;
      const failuresBefore = failed;
      if (hit) {
        hits++;
        latency += 0.6;
        success++;
      } else {
        let finish = time,
          unavailable = false;
        for (let j = 0; j < (fanout ? c.shards : 1); j++) {
          const shard = fanout ? j : owner;
          shardRequests[shard]++;
          if (shard === down) {
            unavailable = true;
            continue;
          }
          const cost =
            (write
              ? 3 + Number(c.index)
              : fanout
                ? size * 0.001 + 2
                : readCost) *
            (1 + 0.07 * (c.shards - 1));
          queues[shard] = Math.max(queues[shard], time) + cost;
          busy += cost;
          finish = Math.max(finish, queues[shard]);
        }
        latency +=
          finish - time + (fanout ? c.shards * 0.5 : 0) + (c.cache ? 0.8 : 0);
        if (unavailable || latency >= 2000) {
          failed++;
          latency = 2000;
        } else {
          success++;
          if (write) {
            cache.delete(0);
            cache.delete(customer);
          } else if (c.cache) cache.set(key, time + 5000);
        }
      }
      record(
        traces,
        c,
        i,
        failed === failuresBefore,
        latency,
        write ? "write" : hit ? "hit" : c.cache ? "miss" : "off",
      );
      workers[worker] = time + latency;
      latencies.push(latency);
    }
    const sorted = latencies.slice().sort((a, b) => a - b);
    if (!sorted.length) continue;
    const q = (p: number) =>
      Number(sorted[Math.ceil(sorted.length * p) - 1].toFixed(2));
    const sample: Sample = {
      second,
      p50: q(0.5),
      p90: q(0.9),
      p95: q(0.95),
      p99: q(0.99),
      success,
      failed,
      dropped,
      rps: success + failed - before,
      cpu: Math.min(100, busy / (second * 10 * c.shards)),
      memory:
        48 * c.shards +
        size * c.shards * 0.00015 +
        (c.cache ? 12 + cache.size * 0.002 : 0),
      hitRate: c.cache && reads ? (100 * hits) / reads : undefined,
      shardRequests: shardRequests.slice(),
    };
    emit(
      {
        traces: traces.slice(),
        summary: { ...sample, rps: (success + failed) / second },
      },
      sample,
    );
  }
  if (down !== null)
    emit(
      { down: null },
      undefined,
      "Model • outage still active at end of workload",
    );
  emit(
    {},
    undefined,
    "Simulation complete. Persisted data correctness requires live infrastructure.",
  );
}
