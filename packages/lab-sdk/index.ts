import { z } from "zod";
import { createHash } from "node:crypto";
import type { Config, Context, Run } from "../contracts/index";
import { order, request } from "../../services/ecommerce/generator";

const int = (min: number, max: number) => z.number().int().min(min).max(max);
export const schema = z.strictObject({
  mode: z.enum(["simulation", "live"]),
  seed: int(0, 2147483647),
  users: int(1, 10_000_000),
  active: int(1, 10_000_000),
  products: int(1, 1_000_000),
  orders: int(0, 100_000_000),
  shards: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8)]),
  partition: z.boolean(),
  cache: z.boolean(),
  index: z.boolean(),
  warmCache: z.boolean(),
  aggregate: z.boolean(),
  rps: int(1, 1000),
  vus: int(1, 200),
  duration: int(5, 120),
  warmup: int(0, 30),
  trials: int(1, 3),
  reads: int(0, 100),
  pattern: z.enum(["uniform", "hotspot", "burst", "random"]),
  router: z.string().min(1).max(2048).optional(),
});
export function validate(body: unknown): Config {
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw Error(
      parsed.error.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .join(", "),
    );
  const c = parsed.data;
  if (c.active > c.users)
    throw Error("Active customers cannot exceed registered customers");
  if (c.warmCache && !c.warmup)
    throw Error("Set a positive warm-up for a warm cache");
  if (c.warmCache && !c.cache)
    throw Error("Enable Redis before selecting a warm cache");
  if (c.mode === "live") {
    for (const [key, cap] of Object.entries({
      users: 100000,
      orders: 500000,
      products: 20000,
      shards: 4,
      rps: 200,
      vus: 50,
    }) as [keyof Config, number][]) {
      if (Number(c[key]) > cap)
        throw Error("Local live limit for " + key + " is " + cap);
    }
  }
  return c;
}
function digest(values: unknown) {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}
export function dataset(c: Config) {
  return {
    datasetHash: digest(["commerce-v1", c.seed, c.users, c.orders, c.products]),
    generator: "commerce-v1",
    users: c.users,
    products: c.products,
    orders: c.orders,
    preview: Array.from({ length: Math.min(5, c.orders) }, (_, i) =>
      order(c, i + 1),
    ),
  };
}
export function manifest(c: Config) {
  return {
    ...dataset(c),
    workloadHash: digest([
      "traffic-v1",
      c.seed,
      c.active,
      c.rps,
      c.vus,
      c.duration,
      c.pattern,
      c.reads,
      c.aggregate,
      c.products,
      c.warmup,
    ]),
    node: process.version,
    arch: process.arch,
    platform: process.platform,
  };
}
export interface Laboratory {
  id: number;
  version: number;
  validate: typeof validate;
  dataset: typeof dataset;
  request: typeof request;
  execute: (ctx: Context) => Promise<void>;
}
export function compare(a: Run, b: Run) {
  const changed = (
    Object.keys({ ...a.config, ...b.config }) as (keyof Config)[]
  ).filter((k) => a.config[k] !== b.config[k]);
  const warnings: string[] = [];
  if (a.config.mode !== b.config.mode) warnings.push("Execution modes differ");
  if (
    a.meta.datasetHash !== b.meta.datasetHash ||
    a.meta.workloadHash !== b.meta.workloadHash
  )
    warnings.push("Dataset or traffic differs");
  if (changed.length !== 1)
    warnings.push("Change one setting per controlled comparison");
  if (
    [a, b].some(
      (r) =>
        r.status !== "completed" ||
        r.correct !== true ||
        r.trials.some((t) => t.dropped || t.failed) ||
        r.recoveryMs != null,
    )
  )
    warnings.push("Review trial completeness, failures and recovery");
  return { changed, warnings, runs: [a, b] };
}
