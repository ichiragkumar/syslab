export interface Config {
  router?: string;
  mode: "live" | "simulation";
  seed: number;
  users: number;
  active: number;
  products: number;
  orders: number;
  shards: number;
  partition: boolean;
  cache: boolean;
  index: boolean;
  rps: number;
  vus: number;
  duration: number;
  warmup: number;
  trials: number;
  reads: number;
  pattern: "uniform" | "hotspot" | "burst" | "random";
  warmCache: boolean;
  aggregate: boolean;
}
export const defaults: Config = {
  mode: "simulation",
  seed: 42,
  users: 1000,
  active: 100,
  products: 500,
  orders: 10000,
  shards: 1,
  partition: false,
  cache: false,
  index: true,
  rps: 10,
  vus: 10,
  duration: 30,
  warmup: 10,
  trials: 1,
  reads: 80,
  pattern: "uniform",
  warmCache: false,
  aggregate: false,
};
export interface Sample {
  second: number;
  p50: number;
  p90: number;
  p95: number;
  p99: number;
  rps: number;
  success: number;
  failed: number;
  dropped: number;
  cpu?: number;
  memory?: number;
  hitRate?: number;
  connections?: number;
  shardRequests: number[];
  diskBytes?: number;
  networkBytes?: number;
}
export interface Trace {
  index: number;
  customer: number;
  operation: "checkout" | "history" | "global";
  targets: number[];
  cache: string;
  ms: number;
  ok: boolean;
}
export interface Run {
  traces?: Trace[];
  id: string;
  config: Config;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  phase: string;
  startedAt: string;
  endedAt?: string;
  logs: string[];
  samples: Sample[];
  summary?: Sample;
  trial: number;
  trials: Sample[];
  down: number | null;
  correct?: boolean;
  recoveryMs?: number;
  plan?: string;
  error?: string;
  meta: Record<string, unknown>;
}
export interface Context {
  routes?: number[];
  config: Config;
  id: string;
  signal: AbortSignal;
  fault: () => number | null;
  emit: (delta: Partial<Run>, sample?: Sample, log?: string) => void;
}
