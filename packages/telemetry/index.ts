import { request } from "../../services/ecommerce/generator";
import type { Run, Config, Trace } from "../contracts/index";
export function csv(run: Run) {
  const fields = [
    "second",
    "p50",
    "p90",
    "p95",
    "p99",
    "rps",
    "success",
    "failed",
    "dropped",
    "cpu",
    "memory",
    "hitRate",
    "connections",
    "diskBytes",
    "networkBytes",
  ] as const;
  return [
    ["id", "mode", "trial", "datasetHash", "workloadHash", ...fields],
    ...run.trials.map((s, i) => [
      run.id,
      run.config.mode,
      i + 1,
      run.meta.datasetHash,
      run.meta.workloadHash,
      ...fields.map((k) => s[k]),
    ]),
  ]
    .map((r) => r.join(","))
    .join("\r\n");
}

export function record(
  traces: Trace[],
  c: Config,
  index: number,
  ok: boolean,
  ms: number,
  cache: string,
) {
  const { customer, write } = request(c, index);
  const operation = write ? "checkout" : c.aggregate ? "global" : "history";
  const targets =
    cache === "hit"
      ? []
      : operation === "global"
        ? Array.from({ length: c.shards }, (_, i) => i)
        : [customer % c.shards];
  traces.push({ index, customer, operation, targets, cache, ms, ok });
  if (traces.length > 30) traces.shift();
}
