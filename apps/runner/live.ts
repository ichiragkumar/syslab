import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { build } from "esbuild";
import { record } from "../../packages/telemetry/index";
import type {
  Context,
  Config,
  Sample,
  Trace,
} from "../../packages/contracts/index";
import { compose, images, limits } from "../../infra/compose";
import { request, order } from "../../services/ecommerce/generator";

const root = fileURLToPath(new URL("../../", import.meta.url));
function docker(
  args: string[],
  timeout = 15000,
  signal?: AbortSignal,
  onLine?: (line: string) => void,
) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn("docker", args, {
      signal,
      timeout,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let text = "",
      err = "";
    for (const stream of [child.stdout, child.stderr]) {
      createInterface({ input: stream }).on("line", (line) => {
        if (onLine && line.startsWith("SL:")) {
          try {
            onLine(line.slice(3));
          } catch (e) {
            child.kill();
            reject(e);
          }
        } else if (stream === child.stderr)
          err = (err + line + "\n").slice(-2000);
        else text += line + "\n";
      });
    }
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve(text.trim())
        : reject(new Error(err.trim() || "Docker command timed out or failed")),
    );
  });
}

export async function preflight(c: Config) {
  if (c.mode !== "live" || ![1, 2, 4].includes(c.shards))
    throw new Error("Select live mode and 1, 2 or 4 databases.");
  const ranges = [
    [c.users, 1, 100000],
    [c.orders, 0, 500000],
    [c.products, 1, 20000],
    [c.active, 1, c.users],
    [c.rps, 1, 200],
    [c.duration, 5, 120],
    [c.vus, 1, 50],
    [c.trials, 1, 3],
    [c.warmup, 0, 30],
    [c.reads, 0, 100],
  ];
  if (
    ranges.some(([v, min, max]) => !Number.isInteger(v) || v < min || v > max)
  )
    throw new Error("Live workload exceeds local limits.");
  const version = await docker(["compose", "version", "--short"], 5000);
  if (!version) throw new Error("Install Docker Compose v2.");
  const mem = Number(await docker(["info", "--format", "{{.MemTotal}}"], 5000));
  if (!Number.isFinite(mem) || mem < 2 * 1024 ** 3)
    throw new Error("Allocate at least 2 GiB to Docker.");
}

type Point = { index: number; ok: boolean; ms: number; cache: string };
type Audit = {
  customers: number;
  products: number;
  orders: number;
  unique_ids: number;
  bad: number;
  writes: { id: number; customer: number; product: number }[];
};
export function verify(c: Config, rows: Audit[], points: Point[]) {
  const sizes = Array(c.shards).fill(0) as number[];
  for (let id = 1; id <= c.orders; id++)
    sizes[order(c, id).customer % c.shards]++;
  const ids = new Set(
    points.filter((p) => p.ok && request(c, p.index).write).map((p) => p.index),
  );
  if (rows.length !== c.shards) return false;
  for (const [n, row] of rows.entries()) {
    const customers =
      Math.floor(c.users / c.shards) + Number(n > 0 && n <= c.users % c.shards);
    if (
      row.customers !== customers ||
      row.products !== c.products ||
      row.orders !== sizes[n] + row.writes.length ||
      row.unique_ids !== row.orders ||
      row.bad !== 0
    )
      return false;
    for (const w of row.writes) {
      const i = w.id - c.orders - 1,
        expected = request(c, i);
      if (
        !ids.delete(i) ||
        w.customer !== expected.customer ||
        w.product !== expected.product ||
        w.customer % c.shards !== n
      )
        return false;
    }
  }
  return !ids.size;
}

function bytes(text: string) {
  const n = parseFloat(text),
    unit = text
      .trim()
      .replace(/^[\d.\s]+/, "")
      .toLowerCase();
  const m: Record<string, number> = {
    b: 1,
    kb: 1000,
    mb: 1e6,
    gb: 1e9,
    kib: 1024,
    mib: 1024 ** 2,
    gib: 1024 ** 3,
  };
  return n * m[unit];
}
export function resources(lines: string) {
  const stats = lines.split("\n").map((line) => JSON.parse(line));
  const sum = (fn: (s: Record<string, string>) => number) =>
    stats.reduce((acc, s) => acc + fn(s), 0);
  const io = (s: string) =>
    s
      .split("/")
      .map(bytes)
      .reduce((a, b) => a + b, 0);
  return {
    cpu: sum((s) => parseFloat(s.CPUPerc)),
    memory: sum((s) => bytes(s.MemUsage.split("/")[0].trim())) / 1024 ** 2,
    diskBytes: sum((s) => io(s.BlockIO)),
    networkBytes: sum((s) => io(s.NetIO)),
  };
}

export async function live(ctx: Context) {
  const { config: c, signal, emit } = ctx;
  await preflight(c);
  signal.throwIfAborted();
  const name = "sltrial" + randomUUID().replaceAll("-", ""),
    dir = join(tmpdir(), name);
  const prefix = ["compose", "-p", name, "-f", join(dir, "compose.json")];
  const dc = (
    args: string[],
    timeout?: number,
    onLine?: (line: string) => void,
  ) => docker([...prefix, ...args], timeout, signal, onLine);
  const query = (path: string) =>
    dc([
      "exec",
      "-T",
      "shop",
      "node",
      "-e",
      "fetch('http://127.0.0.1:8080/" +
        path +
        "').then(async r=>{if(!r.ok)throw Error(await r.text());console.log(await r.text())})",
    ]);
  const db = Array.from({ length: c.shards }, (_, i) => "db" + i);
  const names = ["shop", ...db, ...(c.cache ? ["cache"] : [])].map(
    (s) => name + "-" + s,
  );
  let provisioned = false;
  await mkdir(dir, { mode: 0o700 });
  try {
    emit(
      { phase: "Provisioning" },
      undefined,
      "Preparing isolated services and seeding PostgreSQL.",
    );
    await Promise.all([
      writeFile(
        join(dir, "compose.json"),
        JSON.stringify(compose(c, randomUUID(), name)),
        { mode: 0o600 },
      ),
      copyFile(join(root, "benchmarks/workload.js"), join(dir, "workload.js")),
      writeFile(join(dir, "routes.json"), JSON.stringify(ctx.routes ?? null)),
      build({
        entryPoints: [join(root, "services/ecommerce/shop.ts")],
        bundle: true,
        platform: "node",
        target: "node24",
        outfile: join(dir, "shop.cjs"),
        external: ["pg-native"],
      }),
    ]);
    const host = await docker(
      [
        "info",
        "--format",
        "{{.ServerVersion}} {{.Architecture}} {{.NCPU}} CPUs {{.MemTotal}} bytes",
      ],
      5000,
      signal,
    );
    provisioned = true;
    await dc(["--profile", "load", "pull", "--policy", "missing"], 240000);
    await dc(["up", "-d", "--wait", "--wait-timeout", "150", "shop"], 165000);
    const plans: string[] = JSON.parse(await query("plans"));
    const versions = await docker([
      "image",
      "inspect",
      "--format",
      "{{.Id}}",
      images.database,
      images.shop,
      images.load,
      ...(c.cache ? [images.cache] : []),
    ]);
    emit({
      plan: plans.map((p, i) => "db" + i + "\n" + p).join("\n\n"),
      meta: { host, limits, images, versions, generator: "commerce-v1" },
    });
    const run = (warm: boolean, line?: (s: string) => void) =>
      dc(
        [
          "run",
          "--rm",
          "-T",
          "--no-deps",
          "-e",
          "WARM=" + (warm ? "yes" : "no"),
          "load",
        ],
        ((warm ? c.warmup : c.duration) + 30) * 1000,
        line,
      );
    if (c.warmup) {
      emit({ phase: "Warming" }, undefined, "Read-only warm-up.");
      await run(true);
    }
    if (c.cache && !c.warmCache) await query("reset");
    const traces: Trace[] = [];
    const points: Point[] = [],
      shardRequests = db.map(() => 0);
    let success = 0,
      hits = 0,
      misses = 0,
      dropped = 0,
      last = 0,
      second = 0,
      meta: Partial<Sample> = {};
    const readings: ReturnType<typeof resources>[] = [];
    const collect = async () => {
      const [stats, connections] = await Promise.all([
        docker(
          ["stats", "--no-stream", "--format", "json", ...names],
          6000,
          signal,
        ),
        query("connections"),
      ]);
      const reading = resources(stats);
      meta = { ...reading, connections: Number(connections) };
      if (points.length) readings.push(reading);
    };
    const snapshot = (summary = false): Sample => {
      const times = points.map((p) => p.ms).sort((a, b) => a - b);
      const percentile = (p: number) =>
        times[Math.ceil(times.length * p) - 1] ?? 0;
      const rps = summary ? points.length / c.duration : points.length - last;
      last = points.length;
      return {
        ...meta,
        second: summary ? c.duration : second,
        p50: percentile(0.5),
        p90: percentile(0.9),
        p95: percentile(0.95),
        p99: percentile(0.99),
        rps,
        success,
        failed: points.length - success,
        dropped,
        shardRequests: [...shardRequests],
        ...(hits + misses ? { hitRate: (hits * 100) / (hits + misses) } : {}),
      };
    };
    let down = false;
    async function fault(n: number) {
      if (!Number.isInteger(n) || !db[n]) throw Error("Invalid fault target");
      await dc(["stop", "-t", "1", db[n]]);
      const start = Date.now();
      emit(
        { down: n },
        undefined,
        "Stopped " + db[n] + ". Monitoring request errors.",
      );
      await delay(3000, undefined, { signal });
      await dc(["start", db[n]]);
      for (let i = 0; i < 40; i++) {
        try {
          await dc([
            "exec",
            "-T",
            db[n],
            "psql",
            "-U",
            "postgres",
            "-c",
            "SELECT 1",
          ]);
          break;
        } catch (e) {
          if (i === 39) throw e;
          await delay(250, undefined, { signal });
        }
      }
      emit(
        { down: null, recoveryMs: Date.now() - start },
        undefined,
        db[n] + " passed SQL recovery probe.",
      );
      down = false;
    }
    // Check collection readiness separately from measurements.
    await collect();
    meta = {};
    emit(
      { phase: "Measuring" },
      undefined,
      "k6 measuring traffic inside the private network.",
    );
    let polling: Promise<void> | undefined,
      restore: Promise<void> | undefined,
      faultError: unknown;
    const interval = setInterval(() => {
      second++;
      if (points.length && second < c.duration)
        emit({ traces: traces.slice() }, snapshot());
      if (!down) {
        const n = ctx.fault();
        if (n !== null) {
          down = true;
          restore = fault(n).catch((e) => {
            faultError = e;
          });
        }
      }
      if (!polling)
        polling = collect()
          .catch(() => {
            meta = {};
          })
          .finally(() => {
            polling = undefined;
          });
    }, 1000);
    try {
      await run(false, (text) => {
        const p = JSON.parse(text);
        if ("dropped" in p) {
          dropped = p.dropped;
          return;
        }
        points.push(p);
        record(traces, c, p.index, p.ok, p.ms, p.cache);
        if (p.ok) success++;
        if (p.cache === "hit") hits++;
        if (p.cache === "miss") misses++;
        const q = request(c, p.index);
        if (p.cache === "hit") return;
        if (c.aggregate && !q.write) db.forEach((_, i) => shardRequests[i]++);
        else shardRequests[q.customer % c.shards]++;
      });
    } finally {
      clearInterval(interval);
      await Promise.all([restore, polling]);
    }
    if (faultError) throw faultError;
    if (!points.length) throw Error("No k6 observations received.");
    emit(
      { phase: "Checking" },
      undefined,
      "Checking customer ownership, order counts and committed writes.",
    );
    const correct = verify(c, JSON.parse(await query("audit")), points);
    const summary = snapshot(true);
    if (readings.length) {
      summary.cpu = readings.reduce((n, s) => n + s.cpu, 0) / readings.length;
      summary.memory = Math.max(...readings.map((s) => s.memory));
    }
    emit(
      { summary, correct, traces },
      summary,
      correct
        ? "Database checks passed."
        : "Data mismatch. Inspect write acknowledgements.",
    );
  } finally {
    if (provisioned) {
      emit(
        { phase: "Cleaning" },
        undefined,
        "Removing trial containers, network and volumes.",
      );
      await docker(
        [
          ...prefix,
          "--profile",
          "load",
          "down",
          "-v",
          "--remove-orphans",
          "-t",
          "2",
        ],
        45000,
      );
    }
    await rm(dir, { recursive: true, force: true });
  }
}
