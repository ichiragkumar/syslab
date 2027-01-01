import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import type { Run, Config, Context } from "../../packages/contracts/index";
import {
  manifest,
  validate,
  dataset,
  type Laboratory,
} from "../../packages/lab-sdk/index";
import { simulate } from "../../packages/simulator/index";
import { request } from "../../services/ecommerce/generator";
import { live, preflight } from "../runner/live";
import { routingTable } from "../workers/challenge";
import type { Store } from "./storage";

export function problem(message: string, statusCode = 400) {
  return Object.assign(new Error(message), { statusCode });
}
export const terminal = (r: Run) => !["queued", "running"].includes(r.status);
export class Engine {
  runs = new Map<string, Run>();
  events = new EventEmitter();
  current?: {
    id: string;
    controller: AbortController;
    finished?: Promise<void>;
    pending?: number;
  };
  lab: Laboratory;
  constructor(
    private store: Store,
    tick?: number,
  ) {
    this.lab = {
      id: 25,
      version: 1,
      dataset,
      validate,
      request,
      execute: (ctx) =>
        ctx.config.mode === "live" ? live(ctx) : simulate(ctx, tick),
    };
  }
  async init() {
    for (const run of await this.store.load()) {
      if (!terminal(run)) {
        Object.assign(run, {
          status: "failed",
          phase: "Interrupted",
          error: "Runner restarted. Check for abandoned lab resources.",
          endedAt: new Date().toISOString(),
        });
        await this.store.save(run);
      }
      this.runs.set(run.id, run);
    }
  }
  get(id: string) {
    const run = this.runs.get(id);
    if (!run) throw problem("Unknown experiment", 404);
    return run;
  }
  async start(config: Config) {
    if (this.current)
      throw problem("Finish or cancel the current experiment first", 409);
    const id = randomUUID(),
      controller = new AbortController();
    this.current = { id, controller };
    try {
      if (config.mode === "live") await preflight(config);
      const routes = config.router
        ? await routingTable(
            config.router,
            Math.min(config.active, 100000),
            config.shards,
          )
        : undefined;
      if (routes && config.active > routes.length)
        throw Error(
          "Limit active customers to 100000 for a custom routing exercise",
        );
      const run: Run = {
        id,
        config,
        status: "queued",
        phase: "Queued",
        logs: [],
        trial: 1,
        trials: [],
        samples: [],
        startedAt: new Date().toISOString(),
        down: null,
        meta: manifest(config),
      };
      await this.store.save(run);
      this.runs.set(id, run);
      this.current.finished = this.execute(run, controller, routes);
      return run;
    } catch (e) {
      this.current = undefined;
      throw e;
    }
  }
  async execute(run: Run, ctrl: AbortController, routes?: number[]) {
    const deadline = setTimeout(
      () => ctrl.abort(Error("Experiment time limit exceeded")),
      30 * 60 * 1000,
    );
    const emit: Context["emit"] = (delta, sample, log) => {
      const meta = { ...run.meta, ...delta.meta };
      Object.assign(run, delta, { meta });
      if (sample) run.samples.push(sample);
      if (log) run.logs.push("T" + run.trial + " · " + log);
      this.events.emit(run.id, run);
    };
    const fault = () => {
      const job = this.current;
      if (!job || job.pending === undefined) return null;
      const n = job.pending;
      delete job.pending;
      return n;
    };
    const reports: unknown[] = [];
    try {
      for (let i = 1; i <= run.config.trials; i++) {
        ctrl.signal.throwIfAborted();
        fault();
        emit(
          {
            trial: i,
            status: "running",
            phase: "Preparing",
            samples: [],
            traces: [],
            summary: undefined,
            correct: undefined,
            recoveryMs: undefined,
            down: null,
          },
          undefined,
          "Preparing " + run.config.mode + " trial " + i,
        );
        await this.lab.execute({
          config: run.config,
          id: run.id,
          signal: ctrl.signal,
          emit,
          fault,
          routes,
        });
        ctrl.signal.throwIfAborted();
        if (!run.summary) throw Error("Missing trial summary");
        run.trials.push(run.summary);
        reports.push({
          correct: run.correct,
          recoveryMs: run.recoveryMs,
          samples: run.samples,
          traces: run.traces,
          plan: run.plan,
        });
        if (i < run.config.trials) await this.store.save(run);
      }
      if (run.config.mode === "live")
        run.correct = (reports as { correct: boolean }[]).every(
          (x) => x.correct === true,
        );
      run.status = "completed";
    } catch (e) {
      run.status = ctrl.signal.aborted ? "cancelled" : "failed";
      run.error = ctrl.signal.aborted
        ? String(ctrl.signal.reason)
        : e instanceof Error
          ? e.message
          : "Trial failed";
      run.logs.push(run.error);
    } finally {
      clearTimeout(deadline);
      run.endedAt = new Date().toISOString();
      run.meta.trialReports = reports;
      run.phase = run.status;
      try {
        await this.store.save(run);
      } catch {
        run.status = "failed";
        run.error = "Unable to save results";
      }
      this.current = undefined;
      emit({});
    }
  }
  action(id: string, shard?: number) {
    const run = this.get(id),
      job = this.current;
    if (job?.id !== id || terminal(run))
      throw problem("Experiment is not running", 409);
    if (shard === undefined) {
      job.controller.abort("Cancelled by learner");
      return;
    }
    if (!Number.isInteger(shard) || shard < 0 || shard >= run.config.shards)
      throw problem("Invalid shard");
    if (
      run.phase !== "Measuring" ||
      job.pending !== undefined ||
      run.down !== null
    )
      throw problem("Wait for active measurement and a healthy topology", 409);
    job.pending = shard;
  }
  async delete(id: string) {
    if (!terminal(this.get(id))) throw problem("Cancel before deleting", 409);
    await this.store.remove(id);
    this.runs.delete(id);
  }
  async close() {
    this.current?.controller.abort("Server stopping");
    await this.current?.finished;
    await this.store.close();
  }
}
