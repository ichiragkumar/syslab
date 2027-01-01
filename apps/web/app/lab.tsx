import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Play,
  Maximize2,
  Minimize2,
  Activity,
  Square,
  Zap,
  Terminal,
  Settings2,
  BookOpen,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Group, Panel, Separator } from "react-resizable-panels";
import { Topology } from "../../../packages/ui/Topology";
import {
  defaults,
  type Run,
  type Config,
  type Sample,
} from "../../../packages/contracts";
import {
  PLAYBOOK_LIBRARY,
  type CaseStudy,
  type PlaybookLibrary,
} from "../../../packages/contracts/playbooks/index";
import { api } from "./state";
import { Guide } from "./guide";
import { DatabaseExplorer } from "./database";
import "./lab.css";

const busy = (run?: Run) =>
  run?.status === "running" || run?.status === "queued";
const mode = (c: Config) =>
  c.mode === "live" ? "Live infrastructure" : "Simulation";
type Props = {
  run?: Run;
  runs: Run[];
  update: (r?: Run) => void;
  dark: boolean;
  initialTab?: string;
  activeCase?: CaseStudy;
  onSelectCase?: (item?: CaseStudy) => void;
};

export function Lab({
  run,
  runs,
  update,
  dark,
  initialTab,
  activeCase,
  onSelectCase,
}: Props) {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api<{ live: boolean; reason: string }>("/health"),
    refetchInterval: 15000,
  });
  const playbooks = useQuery({
    queryKey: ["playbooks"],
    queryFn: () =>
      api<PlaybookLibrary>("/playbooks").catch(() => PLAYBOOK_LIBRARY),
    staleTime: 60_000,
  });
  const client = useQueryClient();
  const [localCase, setLocalCase] = useState<CaseStudy | undefined>(activeCase);
  const currentCase = onSelectCase ? activeCase : localCase;
  const selectCase = onSelectCase ?? setLocalCase;
  const [config, set] = useState(run?.config ?? defaults);
  const [tab, show] = useState(initialTab ?? "Architecture");
  useEffect(() => {
    show((current) =>
      initialTab === "Local database"
        ? "Local database"
        : current === "Local database"
          ? "Architecture"
          : current,
    );
    expand(false);
    toggle(false);
  }, [initialTab]);
  const architecture = tab === "Architecture";
  const [reference, pin] = useState<Run>();
  const [pair, pairRuns] = useState<string[]>();
  const [wide, expand] = useState(false);
  const [pending, wait] = useState(false);
  const [error, report] = useState("");
  const [offline, disconnect] = useState(false);
  const [configure, toggle] = useState(false);
  const [mobile, narrow] = useState(false);
  const active = busy(run);
  const key = active ? run?.id : undefined;
  const appliedCaseId = useRef<number | undefined>(
    run ? currentCase?.id : undefined,
  );
  const activeCaseRef = useRef(currentCase);
  activeCaseRef.current = currentCase;
  const activeRef = useRef(active);
  activeRef.current = active;
  const updateRef = useRef(update);
  updateRef.current = update;
  const activeCaseId = currentCase?.id;
  useEffect(() => {
    if (activeCaseId === undefined) {
      appliedCaseId.current = undefined;
      return;
    }
    if (appliedCaseId.current === activeCaseId || activeRef.current) return;
    const item = activeCaseRef.current;
    if (!item) return;
    appliedCaseId.current = activeCaseId;
    set({ ...defaults, ...item.preset });
    updateRef.current(undefined);
    report("");
  }, [activeCaseId]);
  const groupedCases = useMemo(() => {
    const list = playbooks.data?.cases ?? [];
    const groups = new Map<string, CaseStudy[]>();
    for (const item of list) {
      const bucket = groups.get(item.domain) ?? [];
      bucket.push(item);
      groups.set(item.domain, bucket);
    }
    if (currentCase && !list.some((item) => item.id === currentCase.id)) {
      const bucket = groups.get(currentCase.domain) ?? [];
      bucket.push(currentCase);
      groups.set(currentCase.domain, bucket);
    }
    return [...groups.entries()];
  }, [playbooks.data, currentCase]);
  function chooseCase(next?: CaseStudy) {
    if (active || pending) return;
    if (!next) {
      appliedCaseId.current = undefined;
      selectCase(undefined);
      set(defaults);
      update(undefined);
      report("");
      return;
    }
    selectCase(next);
  }
  useEffect(() => {
    const mq = matchMedia("(max-width: 1070px)");
    const check = () => narrow(mq.matches);
    check();
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, []);
  useEffect(() => {
    if (!key) return;
    const stream = new EventSource("/v1/experiments/" + key + "/events");
    stream.onmessage = (e) => {
      const snapshot = JSON.parse(e.data) as Run;
      update(snapshot);
      if (!busy(snapshot)) {
        stream.close();
        void client.invalidateQueries({ queryKey: ["runs"] });
      }
    };
    stream.onopen = () => disconnect(false);
    stream.onerror = () => disconnect(true);
    return () => stream.close();
  }, [key, update, client]);
  async function execute(
    action?: "faults" | "cancel",
    shard?: number,
    overrideConfig?: Config,
  ) {
    if (pending) return;
    report("");
    wait(true);
    try {
      if (action)
        await api("/experiments/" + run?.id + "/" + action, { shard });
      else {
        const target = overrideConfig ?? config;
        if (overrideConfig) set(overrideConfig);
        const created = await api<Run>("/experiments", target);
        update(created);
        pairRuns(undefined);
        moveTo("Architecture");
        void client.invalidateQueries({ queryKey: ["runs"] });
      }
    } catch (e) {
      report(String(e));
    } finally {
      wait(false);
    }
  }
  function draft(next: Config) {
    if (!active && !pending) {
      set(next);
      update(undefined);
      report("");
    }
  }
  const cfg = run?.config ?? config;
  const sample = run?.summary ?? run?.samples.at(-1);
  const comparisonRuns = pair
    ? pair
        .map((id) =>
          run?.id === id
            ? run
            : reference?.id === id
              ? reference
              : runs.find((r) => r.id === id),
        )
        .filter((r): r is Run => !!r)
        .concat(runs.filter((r) => !pair.includes(r.id)))
    : runs;
  const controlled =
    reference &&
    reference.config.shards !== cfg.shards &&
    Object.keys({ ...reference.config, ...cfg }).every(
      (k) =>
        k === "shards" ||
        cfg[k as keyof Config] === reference.config[k as keyof Config],
    );
  function moveTo(next: string) {
    if (
      next === "Local database" &&
      window.location.hash.toLowerCase() !== "#database"
    )
      window.location.hash = "Database";
    else if (
      next !== "Local database" &&
      window.location.hash.toLowerCase() === "#database"
    )
      window.location.hash = "Playground";
    show(next);
    if (mobile || window.scrollY > 200) window.scrollTo(0, 0);
    toggle(false);
    expand(false);
  }
  const examples = useMemo(() => {
    const liveOk = cfg.mode === "live" && Boolean(health.data?.live);
    const runMode: Config["mode"] = liveOk ? "live" : "simulation";
    const clampRps = (n: number) => (liveOk ? Math.min(n, 160) : n);
    const clampShards = (n: number) => (liveOk ? Math.min(n, 4) : n);
    const recommendedBase: Config = currentCase
      ? { ...defaults, ...currentCase.preset }
      : {
          ...defaults,
          shards: 4,
          index: true,
          cache: true,
          warmCache: true,
          pattern: "hotspot",
          rps: 180,
        };
    return [
      {
        id: "single-db",
        label: "1 DB bottleneck",
        detail: "1 shard · no cache · hotspot",
        why: "Watch tail latency climb when one database serves all reads.",
        config: {
          ...defaults,
          mode: runMode,
          shards: 1,
          index: true,
          cache: false,
          warmCache: false,
          aggregate: false,
          pattern: "hotspot" as const,
          rps: clampRps(180),
          duration: 8,
        },
      },
      {
        id: "recommended",
        label: currentCase
          ? `${currentCase.company} preset`
          : "4 shards + Redis",
        detail: `${clampShards(recommendedBase.shards)} ${clampShards(recommendedBase.shards) === 1 ? "shard" : "shards"} · ${recommendedBase.cache ? "cached" : "uncached"} · ${recommendedBase.pattern}`,
        why: currentCase
          ? "Runs the workload shape matched to this case study."
          : "Spreads misses across shards and serves hot reads from Redis.",
        config: {
          ...recommendedBase,
          mode: runMode,
          shards: clampShards(recommendedBase.shards),
          rps: clampRps(recommendedBase.rps),
          duration: 8,
        },
      },
      {
        id: "fanout-stress",
        label: "Fan-out stress",
        detail: "4 shards · no cache · global reads",
        why: "Every read hits all 4 shards — compare p95 against point lookups.",
        config: {
          ...defaults,
          mode: runMode,
          shards: clampShards(4),
          index: true,
          cache: false,
          warmCache: false,
          aggregate: true,
          pattern: "burst" as const,
          rps: clampRps(140),
          duration: 8,
        },
      },
    ];
  }, [cfg.mode, currentCase, health.data?.live]);

  const activeExampleId = examples.find(
    (ex) =>
      ex.config.shards === cfg.shards &&
      ex.config.cache === cfg.cache &&
      ex.config.aggregate === cfg.aggregate &&
      ex.config.pattern === cfg.pattern,
  )?.id;

  function runExample(nextConfig: Config) {
    if (active || pending) return;
    if (run?.status === "completed") pin(run);
    void execute(undefined, undefined, nextConfig);
  }

  const paneScroll = architecture && !mobile && !wide ? "" : undefined;
  const controls = (
    <form
      className="controls"
      data-lenis-prevent={paneScroll}
      onInvalid={(e) => {
        let detail = (e.target as HTMLElement).closest("details");
        while (detail) {
          detail.open = true;
          detail = detail.parentElement?.closest("details") ?? null;
        }
        toggle(true);
        expand(false);
        report("Check the highlighted settings in Experiment setup.");
      }}
      id="config"
      onSubmit={(e) => {
        e.preventDefault();
        if (!active) void execute();
      }}
    >
      <h3>
        <Settings2 />
        Experiment setup
      </h3>
      <fieldset disabled={active || pending}>
        <label>
          Execution mode
          <select
            value={cfg.mode}
            onChange={(e) =>
              draft({ ...cfg, mode: e.target.value as Config["mode"] })
            }
          >
            <option value="simulation">Simulation</option>
            <option value="live">Live infrastructure</option>
          </select>
        </label>
        <p className="mode-note">
          {cfg.mode === "live"
            ? "Docker creates fresh databases for each trial and removes them afterward."
            : "A model estimates performance without starting databases. Your results are saved."}
        </p>
        {cfg.mode === "live" && !health.data?.live && (
          <p role="alert">
            {health.data?.reason ||
              health.error?.message ||
              "Checking live runner…"}
          </p>
        )}
        {cfg.mode === "live" && (
          <details>
            <summary>Local limits</summary>
            <p>
              Up to 4 databases, 100,000 users, 20,000 products, 500,000 orders,
              200 requests per second and 50 virtual users.
            </p>
          </details>
        )}
        <Settings config={cfg} set={draft} />
        <button type="button" className="quiet" onClick={() => draft(defaults)}>
          Reset configuration
        </button>
      </fieldset>
    </form>
  );
  const main = (
    <div className="workspace" data-lenis-prevent={paneScroll}>
      {tab === "Local database" ? (
        <DatabaseExplorer />
      ) : tab === "Challenge" ? (
        <Guide
          dark={dark}
          navigate={moveTo}
          router={cfg.router}
          apply={(router) => draft({ ...cfg, router })}
          disabled={active || pending}
        />
      ) : tab === "Compare" ? (
        <Comparison
          runs={comparisonRuns}
          open={(r) => {
            if (!active) {
              set(r.config);
              update(r);
              moveTo("Architecture");
            }
          }}
          locked={active || pending}
        />
      ) : (
        <>
          <section className="lab-prompt">
            {active ? (
              <>
                <h2>
                  {run?.down != null
                    ? "Shard " + run.down + " is offline"
                    : run?.phase === "Measuring"
                      ? "Watch the requests arrive"
                      : run?.phase}
                </h2>
                <p>
                  {run?.phase === "Measuring"
                    ? run.down != null
                      ? "Which orders still load? Check failed requests and watch for recovery."
                      : "Each database shows its share of requests. Stop a shard to test recovery, or let the run finish for a fair comparison."
                    : "Wait for the runner to finish this step. The run log records changes."}
                </p>
                {run?.phase === "Measuring" && (
                  <progress
                    aria-label="Trial progress"
                    max={cfg.duration}
                    value={sample?.second ?? 0}
                  />
                )}
              </>
            ) : run?.status === "completed" ? (
              <>
                <h2>
                  {run.correct === false
                    ? "Check data before comparing speed"
                    : run.summary?.failed
                      ? "Some requests failed"
                      : "Your results are saved"}
                </h2>
                <p>
                  {run.correct === false
                    ? "Inspect the audit and order log. A lower latency means little if orders go missing."
                    : run.summary?.failed
                      ? "Check the request log for the affected customers. Keep this run separate from a healthy baseline."
                      : controlled
                        ? "Open Compare to check response times and failures side by side."
                        : "Repeat with a different shard count. Keep the customers and traffic the same."}
                </p>
                {controlled && reference ? (
                  <button
                    onClick={() => {
                      pairRuns([run.id, reference.id]);
                      moveTo("Compare");
                    }}
                  >
                    Compare with baseline
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      pin(run);
                      draft({ ...cfg, shards: cfg.shards === 1 ? 2 : 1 });
                    }}
                  >
                    {cfg.shards === 1 ? "Try two shards" : "Try one database"}
                  </button>
                )}
              </>
            ) : (
              <>
                <h2>
                  {controlled
                    ? "Repeat the workload"
                    : currentCase
                      ? `Interactive model · ${currentCase.company}`
                      : cfg.shards === 1
                        ? "Start with one database"
                        : "Follow a customer’s orders"}
                </h2>
                <p>
                  {controlled
                    ? "Only the shard count has changed. Run the experiment again to compare it with your saved baseline."
                    : currentCase
                      ? `Testing a ${cfg.shards}-${cfg.shards === 1 ? "database" : "shard"}, ${cfg.cache ? "Redis-cached" : "uncached"}, ${cfg.pattern} workload (${cfg.rps} req/s). Pick a worked example below or click Run experiment.`
                      : cfg.shards === 1
                        ? "Run the experiment to see how long customers wait for an order history. Then split the orders across two databases and compare."
                        : "Each shard holds a different group of customers. Pick an example below or trace a lookup to see which shard handles it."}
                </p>
              </>
            )}
          </section>
          <section className="lab-examples" aria-label="Worked examples">
            <div className="lab-examples-head">
              <span>Try an example</span>
              <span className="lab-examples-hint">
                One click applies settings and runs an 8s{" "}
                {cfg.mode === "live" && health.data?.live
                  ? "live"
                  : "simulated"}{" "}
                run
              </span>
            </div>
            <div className="lab-examples-grid">
              {examples.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  className="lab-example-card"
                  aria-pressed={activeExampleId === ex.id}
                  disabled={active || pending}
                  onClick={() => runExample(ex.config)}
                >
                  <span className="lab-example-title">
                    <Play size={13} aria-hidden="true" />
                    {ex.label}
                  </span>
                  <span className="lab-example-meta">{ex.detail}</span>
                  <span className="lab-example-why">{ex.why}</span>
                </button>
              ))}
            </div>
          </section>
          <div className="canvas">
            <div className="spread">
              <span>
                {run ? run.status : "Draft topology"} · {mode(cfg)}
              </span>
              <span>{cfg.router ? "Your router" : "Built-in router"}</span>
            </div>
            <Lookup
              config={cfg}
              down={run?.down ?? null}
              traffic={sample?.shardRequests}
            />
          </div>
          {run && (
            <div className="console">
              <h3>
                <Terminal />
                Run log
              </h3>
              <pre>{run.logs.join("\n") || run.phase}</pre>
              {run?.traces?.length ? (
                <details>
                  <summary>
                    {run.config.mode === "live"
                      ? "k6 request log"
                      : "Modelled request log"}
                  </summary>
                  <p>
                    Latest {run.traces.length} requests. Shards show intended
                    routes. A cache hit skips the database.
                  </p>
                  <pre>
                    {run.traces
                      .map((t) =>
                        [
                          "#" + t.index,
                          t.operation,
                          "customer " + t.customer,
                          t.cache === "hit"
                            ? "Redis hit"
                            : "DB " + t.targets.join(","),
                          t.ok ? "OK" : "FAILED",
                          t.ms.toFixed(2) + " ms",
                        ].join(" · "),
                      )
                      .join("\n")}
                  </pre>
                </details>
              ) : null}
              {run?.plan && (
                <details>
                  <summary>Query plan</summary>
                  <pre>{run.plan}</pre>
                </details>
              )}
              {run && (
                <details>
                  <summary>Environment and samples</summary>
                  <pre>{JSON.stringify(run.meta, null, 2)}</pre>
                </details>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
  const metrics = (
    <div className="metrics" data-lenis-prevent={paneScroll}>
      <h3>
        <Activity />
        {cfg.mode === "simulation" ? "Simulated results" : "Measured results"}
      </h3>
      {run && (
        <p className="mono">
          {run.phase} · Trial {run.trial}/{cfg.trials}
        </p>
      )}
      <Metrics
        sample={sample}
        run={run}
        config={cfg}
        busyRun={active}
        onQuickRun={() => {
          const target = examples[1]?.config ?? { ...cfg, duration: 8 };
          runExample(target);
        }}
        onFollowUp={() => {
          if (!run || active || pending) return;
          if (controlled && reference) {
            pairRuns([run.id, reference.id]);
            moveTo("Compare");
            return;
          }
          pin(run);
          if (cfg.shards > 1) {
            void execute(undefined, undefined, { ...cfg, shards: 1 });
          } else if (cfg.cache) {
            void execute(undefined, undefined, {
              ...cfg,
              cache: false,
              warmCache: false,
            });
          } else {
            void execute(undefined, undefined, {
              ...cfg,
              shards: 4,
              cache: true,
              warmCache: true,
            });
          }
        }}
        followUpLabel={
          controlled && reference
            ? "Compare with baseline"
            : cfg.shards > 1
              ? "Compare vs. 1 DB"
              : cfg.cache
                ? "Re-run with cache OFF"
                : "Compare vs. 4 shards + Redis"
        }
      />
      {run && run.trials.length > 1 && (
        <details>
          <summary>Completed trials</summary>
          {run.trials.map((t, i) => (
            <p key={i}>
              Trial {i + 1} · p95 {fmt(t.p95)} ms · {fmt(t.rps)} req/s ·{" "}
              {t.failed} failed
            </p>
          ))}
        </details>
      )}
      <h3>
        <Zap />
        Database failure
      </h3>
      <p>
        {cfg.shards === 1
          ? "Stopping the only database interrupts all uncached reads."
          : "Stop one shard during measurement. Can the other shards still serve their customers?"}{" "}
        Recovery starts automatically.
      </p>
      <div className="actions">
        {Array.from({ length: cfg.shards }, (_, i) => (
          <button
            key={i}
            type="button"
            className="danger"
            disabled={
              pending ||
              !active ||
              run?.phase !== "Measuring" ||
              run.down !== null
            }
            onClick={() => execute("faults", i)}
          >
            Stop shard {i}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className="lab">
      <div>
        <section className="toolbar">
          <div className="toolbar-copy">
            <h1>
              {currentCase ? currentCase.title : "Database sharding"}
            </h1>
            {tab === "Architecture" && currentCase ? (
              <div className="toolbar-case-line">
                <span>
                  <strong>{currentCase.company}</strong> · {currentCase.domain}{" "}
                  · Case #{String(currentCase.id).padStart(2, "0")}
                </span>
                <a
                  href={currentCase.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lab-case-source"
                >
                  Read blog
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="lab-reset-pill"
                  disabled={active || pending}
                  onClick={() => chooseCase(undefined)}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Reset to Lab 25
                </button>
              </div>
            ) : (
              <p>
                {tab === "Local database"
                  ? "Inspect the rows you seeded locally. Live experiments use separate temporary databases."
                  : tab === "Challenge"
                    ? "Work through the problem at your own pace. Each step saves locally."
                    : tab === "Compare"
                      ? "Compare the same workload before and after changing one setting."
                      : "Split orders across databases, toggle caching, and stop a shard to see how latency and reliability respond."}
              </p>
            )}
          </div>
          <div className="actions">
            {active ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => execute("cancel")}
              >
                <Square />
                Cancel run
              </button>
            ) : architecture ? (
              <button
                form="config"
                className="primary"
                disabled={
                  pending || (cfg.mode === "live" && !health.data?.live)
                }
              >
                <Play />
                {pending ? "Starting…" : "Run experiment"}
              </button>
            ) : (
              <button type="button" onClick={() => moveTo("Architecture")}>
                Back to experiment
              </button>
            )}
          </div>
        </section>
        <section className="lab-scenario" aria-label="Scenario controls">
          <div className="lab-scenario-control">
            <span className="lab-scenario-label">
              <BookOpen size={15} />
              Scenario
            </span>
            <select
              aria-label="System design scenario"
              disabled={active || pending}
              value={currentCase ? String(currentCase.id) : ""}
              onChange={(e) => {
                const value = e.target.value;
                if (!value) {
                  chooseCase(undefined);
                  return;
                }
                const found = (playbooks.data?.cases ?? []).find(
                  (c) => String(c.id) === value,
                );
                if (found) chooseCase(found);
              }}
            >
              <option value="">Lab 25 · Database sharding</option>
              {groupedCases.map(([domain, items]) => (
                <optgroup key={domain} label={domain}>
                  {items.map((item) => (
                    <option key={item.id} value={String(item.id)}>
                      #{String(item.id).padStart(2, "0")} · {item.company} —{" "}
                      {item.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <a href="#Playbooks" className="lab-scenario-link">
            Browse all 100 playbooks
          </a>
        </section>
        {currentCase && (
          <details className="lab-case-brief">
            <summary>
              <span className="lab-case-summary-row">
                <span className="lab-case-meta">
                  <strong>Case notes &amp; failure mode</strong> ·{" "}
                  {currentCase.summary}
                </span>
                <span className="lab-case-tag">
                  {currentCase.region} · {currentCase.difficulty}
                </span>
              </span>
            </summary>
            <div className="lab-case-body">
              <div className="lab-case-grid">
                <div>
                  <h4>Pick this when</h4>
                  <p>{currentCase.pickWhen}</p>
                </div>
                <div>
                  <h4>Architecture concept</h4>
                  <p>{currentCase.architectureConcept}</p>
                </div>
                <div>
                  <h4>Trade-off</h4>
                  <p>{currentCase.tradeoff}</p>
                </div>
                <div>
                  <h4>Failure mode to test</h4>
                  <p>{currentCase.failureMode}</p>
                </div>
              </div>
              <div className="lab-case-footer">
                <div className="lab-case-metrics">
                  <span className="lab-case-metrics-label">
                    Metrics to watch
                  </span>
                  <ul className="lab-case-pills">
                    {currentCase.metricsToWatch.map((metric) => (
                      <li key={metric}>{metric}</li>
                    ))}
                  </ul>
                </div>
                <div className="lab-case-links">
                  <a
                    href={currentCase.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lab-case-source"
                  >
                    {currentCase.blogTitle}
                    <ExternalLink size={14} />
                  </a>
                  <button
                    type="button"
                    disabled={active || pending}
                    onClick={() => chooseCase(undefined)}
                  >
                    <RotateCcw size={14} />
                    Reset to Lab 25
                  </button>
                </div>
              </div>
            </div>
          </details>
        )}
        <div className="lab-navigation">
          {["Architecture", "Local database", "Challenge", "Compare"].map(
            (t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => moveTo(t)}
              >
                {t}
              </button>
            ),
          )}
          {architecture && !mobile && (
            <button
              className="icon"
              aria-label={wide ? "Restore panels" : "Expand workspace"}
              onClick={() => expand(!wide)}
            >
              {wide ? <Minimize2 /> : <Maximize2 />}
            </button>
          )}
        </div>
        {architecture &&
          (wide || (mobile && !configure)) &&
          cfg.mode === "live" &&
          !health.data?.live && (
            <p role="alert">
              {health.data?.reason ||
                health.error?.message ||
                "Checking live runner…"}
            </p>
          )}
        {active && offline && (
          <p role="status">Lost connection. Reconnecting to the run…</p>
        )}
        {(error || run?.error) && <p role="alert">{error || run?.error}</p>}
        {architecture && mobile && !wide && (
          <button
            className="mobile-toggle"
            aria-expanded={configure}
            onClick={() => toggle(!configure)}
          >
            <Settings2 />
            {configure ? "Hide configuration" : "Configure"} · {mode(cfg)} ·{" "}
            {cfg.shards} DB
          </button>
        )}
        {architecture && (wide || mobile) && (
          <div hidden={wide || !configure}>{controls}</div>
        )}
        {architecture && !mobile && !wide && (
          <Group orientation="horizontal" className="gridpanels">
            <Panel defaultSize="24%" minSize="238px">
              {controls}
            </Panel>
            <Separator />
            <Panel minSize="380px">{main}</Panel>
            <Separator />
            <Panel defaultSize="25%" minSize="260px">
              {metrics}
            </Panel>
          </Group>
        )}
      </div>
      {(!architecture || wide || mobile) && main}
      {architecture && mobile && !wide && metrics}
    </div>
  );
}

type Dataset = {
  datasetHash: string;
  preview: { id: number; customer: number; product: number; day: number }[];
};
function Preview({ config }: { config: Config }) {
  const [data, store] = useState<Dataset>();
  const [error, report] = useState("");
  const [pending, wait] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          report("");
          wait(true);
          try {
            store(await api<Dataset>("/datasets", config));
          } catch (e) {
            report(String(e));
          } finally {
            wait(false);
          }
        }}
      >
        {pending ? "Generating…" : "Preview dataset"}
      </button>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <p>
            Seed {config.seed} ·{" "}
            <span className="mono">{data.datasetHash.slice(0, 12)}</span>
            <br />
            Full dataset generated at run time in live mode.
          </p>
          {data.preview.length ? (
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>User</th>
                  <th>Product</th>
                </tr>
              </thead>
              <tbody>
                {data.preview.map((x) => (
                  <tr key={x.id}>
                    <td>{x.id}</td>
                    <td>{x.customer}</td>
                    <td>{x.product}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No initial orders.</p>
          )}
        </>
      )}
    </>
  );
}
function Settings({
  config: c,
  set,
}: {
  config: Config;
  set: (config: Config) => void;
}) {
  const num = (key: keyof Config, label: string, min: number, max: number) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        required
        value={String(c[key])}
        onChange={(e) =>
          set({
            ...c,
            [key]: e.target.value === "" ? "" : Number(e.target.value),
          })
        }
      />
    </label>
  );
  const check = (key: keyof Config, label: string) => (
    <label>
      {label}
      <input
        type="checkbox"
        checked={!!c[key]}
        onChange={(e) =>
          set({
            ...c,
            [key]: e.target.checked,
            ...(key === "cache" && !e.target.checked
              ? { warmCache: false }
              : {}),
          })
        }
      />
    </label>
  );
  return (
    <>
      <details open>
        <summary>Database settings</summary>
        <label>
          Shards
          <select
            aria-label="Shards"
            value={c.shards}
            onChange={(e) => set({ ...c, shards: +e.target.value })}
          >
            {[1, 2, 4, 8].map((n) => (
              <option disabled={c.mode === "live" && n > 4} key={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <p className="mode-note">
          {c.shards === 1
            ? "All orders share a single database."
            : "A customer’s orders stay on the same shard."}
        </p>
        {check("partition", "Table partitioning")}
        {check("index", "Database index")}
        {check("cache", "Distributed cache")}
        {c.cache && check("warmCache", "Warm cache")}
        {check("aggregate", "Global reads")}
        <details className="lab-help">
          <summary>What do these change?</summary>
          <p>
            <b>Partitioning</b> groups orders by month inside each database.
          </p>
          <p>
            <b>Indexing</b> adds a shortcut for customer and date lookups.
            Writes must update the index.
          </p>
          <p>
            <b>Caching</b> saves recent results in Redis. Warm cache keeps
            results loaded during warm-up.
          </p>
          <p>
            <b>Global reads</b> total orders for all customers, so the API asks
            every shard on a cache miss.
          </p>
        </details>
      </details>
      <details open>
        <summary>Workload</summary>
        <label>
          Traffic
          <select
            value={c.pattern}
            onChange={(e) =>
              set({ ...c, pattern: e.target.value as Config["pattern"] })
            }
          >
            {["uniform", "hotspot", "burst", "random"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {num("rps", "Requests / s", 1, c.mode === "live" ? 200 : 1000)}
        {num("duration", "Duration (s)", 5, 120)}
        <details className="lab-help">
          <summary>Advanced workload</summary>
          <p>
            Virtual users limit simultaneous requests. Reads fetch orders.
            Writes create new orders.
          </p>
          {num("vus", "Virtual users", 1, c.mode === "live" ? 50 : 200)}
          {num("reads", "Reads (%)", 0, 100)}
          {num("warmup", "Warm-up (s)", 0, 30)}
          {num("trials", "Trials", 1, 3)}
        </details>
      </details>
      <details>
        <summary>Experiment data · {fmt(c.users)} users</summary>
        <p>
          Registered customers form the dataset. Only active customers send
          traffic. The same seed reproduces the same order history.
        </p>
        <label>
          User preset
          <select
            value={
              [1000, 10000, 100000, 1000000, 10000000].includes(c.users)
                ? String(c.users)
                : "custom"
            }
            onChange={(e) => {
              const n = e.target.value === "custom" ? 5000 : +e.target.value;
              set({ ...c, users: n, active: Math.min(c.active, n) });
            }}
          >
            {[1000, 10000, 100000, 1000000, 10000000].map((n) => (
              <option
                key={n}
                value={n}
                disabled={c.mode === "live" && n > 100000}
              >
                {n.toLocaleString("en")}
              </option>
            ))}
            <option value="custom">Custom</option>
          </select>
        </label>
        {num("seed", "Seed", 0, 2147483647)}
        {num(
          "users",
          "Registered users",
          1,
          c.mode === "live" ? 100000 : 10000000,
        )}
        {num("active", "Active users", 1, c.users)}
        {num("products", "Products", 1, c.mode === "live" ? 20000 : 1000000)}
        {num("orders", "Orders", 0, c.mode === "live" ? 500000 : 100000000)}
        <Preview config={c} key={JSON.stringify(c)} />
      </details>
    </>
  );
}

function Lookup({
  config: c,
  down,
  traffic,
}: {
  config: Config;
  down: number | null;
  traffic?: number[];
}) {
  const [id, set] = useState(1);
  const [tracing, trace] = useState(false);
  const valid = Number.isInteger(id) && id >= 1 && id <= c.users;
  const owner = id % c.shards;
  return (
    <>
      <Topology
        {...c}
        down={down}
        traffic={traffic}
        focus={tracing && valid && !c.aggregate ? owner : undefined}
      />
      <details onToggle={(e) => trace(e.currentTarget.open)}>
        <summary>Trace an order lookup</summary>
        {!c.aggregate && (
          <label>
            Customer ID
            <input
              type="number"
              min={1}
              max={c.users}
              value={id}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        )}
        {!valid && !c.aggregate ? (
          <p>Choose a registered customer from 1 to {c.users}.</p>
        ) : (
          <p aria-live="polite">
            Expected path · Orders API → {c.cache ? "cache miss → " : ""}
            {c.aggregate ? "all shards" : "shard " + owner}.{" "}
            {down !== null && (c.aggregate || down === owner)
              ? "A required shard is unavailable. "
              : ""}
            This preview sends no traffic.
          </p>
        )}
      </details>
    </>
  );
}

const values = [
  ["p50", "p50 · ms"],
  ["p90", "p90 · ms"],
  ["p95", "p95 · ms"],
  ["p99", "p99 · ms"],
  ["rps", "Requests / s"],
  ["success", "Successful"],
  ["failed", "Failed"],
  ["dropped", "Dropped"],
  ["cpu", "CPU · %"],
  ["memory", "Memory · MiB"],
  ["hitRate", "Cache hits · %"],
  ["connections", "Connections"],
  ["diskBytes", "Disk · B"],
  ["networkBytes", "Network · B"],
] as const;
const fmt = (n?: number) =>
  n == null ? "—" : n.toLocaleString("en", { maximumFractionDigits: 2 });
const correctness = (r?: Run) =>
  r?.correct === undefined ? "Unchecked" : r.correct ? "Passed" : "Failed";
function explainSetup(c: Config): string {
  const target = c.aggregate
    ? `every cache miss fans out across all ${c.shards} ${c.shards === 1 ? "database" : "shards"}`
    : c.shards === 1
      ? "all uncached requests queue on 1 database"
      : `uncached reads route directly to 1 of ${c.shards} ${c.index ? "indexed " : ""}shards`;
  const cachePart = c.cache
    ? `Redis ${c.warmCache ? "(pre-warmed)" : "(cold start)"} intercepts repeat reads, and `
    : "Caching is off, so ";
  return `${cachePart}${target} under ${c.pattern} traffic at ${c.rps} req/s.`;
}

function explainOutcome(c: Config, sample: Sample): string {
  const label =
    c.mode === "simulation" ? "Simulated takeaway" : "Measured takeaway";
  if ((sample.failed ?? 0) > 0) {
    return `${label}: ${fmt(sample.failed)} requests failed (p95 ${fmt(sample.p95)} ms) during overload or shard outage, while healthy shards kept serving.`;
  }
  const hitPart =
    c.cache && sample.hitRate !== undefined
      ? `Redis absorbed ${fmt(sample.hitRate)}% of reads`
      : c.aggregate
        ? `global reads fanned out to all ${c.shards} shards`
        : `${c.shards} ${c.shards === 1 ? "database handled" : "shards split"} the traffic`;
  return `${label}: p95 finished at ${fmt(sample.p95)} ms at ${fmt(sample.rps)} req/s with 0 failed requests — ${hitPart}.`;
}

function Metrics({
  sample,
  run,
  config,
  busyRun,
  onQuickRun,
  onFollowUp,
  followUpLabel,
}: {
  sample?: Sample;
  run?: Run;
  config: Config;
  busyRun: boolean;
  onQuickRun: () => void;
  onFollowUp: () => void;
  followUpLabel: string;
}) {
  const [series, plot] = useState("p95");
  const metric = values.find(([key]) => key === series) ?? values[2];
  return (
    <>
      <p className="metric-note">
        p95 latency is the time within which 95% of requests finish.
      </p>
      {sample ? (
        <>
          <div className="lab-verdict" role="status">
            {explainOutcome(config, sample)}
          </div>
          <div className="lab-kpi-grid">
            <dl>
              <dt>p95 latency</dt>
              <dd className="big">{fmt(sample.p95)} ms</dd>
            </dl>
            <dl>
              <dt>Requests / s</dt>
              <dd>{fmt(sample.rps)}</dd>
            </dl>
            <dl>
              <dt>{config.cache ? "Cache hits" : "p50 latency"}</dt>
              <dd>
                {config.cache
                  ? `${fmt(sample.hitRate)}%`
                  : `${fmt(sample.p50)} ms`}
              </dd>
            </dl>
            <dl>
              <dt>Failed</dt>
              <dd>{fmt(sample.failed)}</dd>
            </dl>
          </div>
        </>
      ) : (
        <div className="lab-expect-card">
          <div className="lab-expect-pills">
            <span>
              {config.shards} {config.shards === 1 ? "DB" : "shards"}
            </span>
            <span>{config.cache ? "Redis ON" : "No cache"}</span>
            <span>{config.pattern}</span>
            <span>{config.rps} req/s</span>
          </div>
          <p className="lab-expect-copy">
            {busyRun ? "Waiting for the first requests…" : explainSetup(config)}
          </p>
          {!busyRun && (
            <button
              type="button"
              className="lab-quick-run"
              onClick={onQuickRun}
            >
              <Play size={14} aria-hidden="true" />
              Run quick 8s example
            </button>
          )}
        </div>
      )}
      {sample && (
        <div className="chart">
          <label>
            Chart
            <select value={series} onChange={(e) => plot(e.target.value)}>
              {values.map(([key, label]) => (
                <option
                  value={key}
                  key={key}
                  disabled={sample[key] === undefined}
                >
                  {label}
                </option>
              ))}
            </select>
          </label>
          {sample[metric[0]] === undefined ? (
            <p>No observation available for this metric.</p>
          ) : (
            <ResponsiveContainer height={126} width="100%" minWidth={0}>
              <AreaChart data={run?.samples}>
                <XAxis
                  dataKey="second"
                  unit="s"
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                />
                <YAxis
                  width={40}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--raised)",
                    borderColor: "var(--line)",
                  }}
                  labelFormatter={(v) => v + "s"}
                />
                <Area
                  dataKey={metric[0]}
                  name={metric[1]}
                  stroke="var(--accent)"
                  fill="var(--accent)"
                  fillOpacity={0.13}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
      {run?.status === "completed" && !busyRun && (
        <button
          type="button"
          className="lab-followup-btn"
          onClick={onFollowUp}
        >
          {followUpLabel}
        </button>
      )}
      {sample && (
        <>
          <details className="lab-help">
            <summary>More measurements</summary>
            <p>A dash means no observation is available.</p>
            {values
              .filter(([k]) => !["p95", "rps", "failed"].includes(k))
              .map(([k, l]) => (
                <dl key={k}>
                  <dt>{l}</dt>
                  <dd>{fmt(sample?.[k])}</dd>
                </dl>
              ))}
          </details>
          {run?.config.mode === "live" && (
            <dl>
              <dt>Order checks</dt>
              <dd>{correctness(run)}</dd>
            </dl>
          )}
          {run?.recoveryMs !== undefined && (
            <dl>
              <dt>Recovery · ms</dt>
              <dd>{fmt(run.recoveryMs)}</dd>
            </dl>
          )}
        </>
      )}
    </>
  );
}

export function Comparison({
  runs,
  open,
  locked,
  removed,
}: {
  runs: Run[];
  open: (r: Run) => void;
  locked?: boolean;
  removed?: (id: string) => void;
}) {
  const client = useQueryClient();
  const [error, report] = useState("");
  async function remove(run: Run) {
    if (
      !window.confirm(
        "Permanently delete run " + run.id + " and its saved results?",
      )
    )
      return;
    report("");
    try {
      const res = await fetch("/v1/experiments/" + run.id, {
        method: "DELETE",
      });
      if (!res.ok)
        throw Error(
          "Could not delete this run. Refresh history and try again.",
        );
      removed?.(run.id);
      await client.invalidateQueries({ queryKey: ["runs"] });
    } catch (e) {
      report(String(e));
    }
  }
  const [left, A] = useState(""),
    [right, B] = useState("");
  const a = runs.find((r) => r.id === left) ?? runs[1] ?? runs[0];
  const b = runs.find((r) => r.id === right) ?? runs[0];
  if (!a || !b)
    return (
      <article>
        <h2>No experiments yet</h2>
        <p>
          Run a baseline, change the shard count and run again. Results are
          saved automatically.
        </p>
      </article>
    );
  const select = (r: Run, set: (id: string) => void, label: string) => (
    <div>
      <label>
        {label}
        <select value={r.id} onChange={(e) => set(e.target.value)}>
          {runs.map((x) => (
            <option key={x.id} value={x.id}>
              {x.id.slice(0, 7)} · {x.config.mode} · {x.config.shards} DB ·{" "}
              {x.status}
            </option>
          ))}
        </select>
      </label>
      <p>{new Date(r.startedAt).toLocaleString()}</p>
      <div className="actions">
        <button disabled={locked} type="button" onClick={() => open(r)}>
          Open
        </button>
        {["csv", "json"].map((f) => (
          <a key={f} href={"/v1/experiments/" + r.id + "/export?format=" + f}>
            {f.toUpperCase()}
          </a>
        ))}
        {removed && (
          <button
            className="danger"
            disabled={busy(r)}
            onClick={() => remove(r)}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
  const diff = (Object.keys(defaults) as (keyof Config)[])
    .concat("router")
    .filter((k) => a.config[k] !== b.config[k]);
  const val = (r: Run, k: keyof Config) =>
    k === "router"
      ? r.config.router
        ? "Custom"
        : "Built-in"
      : String(r.config[k]);
  return (
    <article className="compare">
      {error && <p role="alert">{error}</p>}
      <div className="pair">
        {select(a, A, "Run A")}
        {select(b, B, "Run B")}
      </div>
      <p>
        {a.id === b.id
          ? "Choose a different run to compare."
          : a.config.mode !== b.config.mode
            ? "Simulation and measured data cannot be compared."
            : diff.length > 1
              ? "Several settings changed. You cannot isolate one effect."
              : "Check load, errors and resource limits before drawing conclusions."}
      </p>
      {a.id !== b.id && (
        <>
          {(a.meta.datasetHash !== b.meta.datasetHash ||
            a.meta.workloadHash !== b.meta.workloadHash) && (
            <p className="danger">
              Dataset or traffic differs. Replay the same seed and traffic
              settings to isolate the architecture change.
            </p>
          )}
          {[a, b].some(
            (x) =>
              x.status !== "completed" ||
              x.trials.some((t) => t.failed || t.dropped) ||
              x.recoveryMs !== undefined ||
              x.correct === false,
          ) && (
            <p className="danger">
              Inspect incomplete runs, errors and outages before comparing
              speed.
            </p>
          )}
        </>
      )}
      {[a, b].some((x) => x.config.trials > 1) && (
        <p>Results show the latest trial. Export JSON for all trial samples.</p>
      )}
      {a.id !== b.id &&
        a.config.mode === b.config.mode &&
        a.status === "completed" &&
        b.status === "completed" &&
        a.summary &&
        b.summary && (
          <section className="result-delta">
            <h3>Response time for 95% of requests</h3>
            <p>
              {fmt(a.summary.p95)} ms in A and {fmt(b.summary.p95)} ms in B.{" "}
              {a.summary.p95 === b.summary.p95
                ? "The recorded p95 values are equal."
                : "The gap is " +
                  fmt(Math.abs(b.summary.p95 - a.summary.p95)) +
                  " ms."}{" "}
              Check how many requests completed before choosing a design.
            </p>
          </section>
        )}
      <table>
        <thead>
          <tr>
            <th>Setting / result</th>
            <th>A · {mode(a.config)}</th>
            <th>B · {mode(b.config)}</th>
          </tr>
        </thead>
        <tbody>
          {diff.map((k) => (
            <tr key={k}>
              <td>{k}</td>
              <td>{val(a, k)}</td>
              <td>{val(b, k)}</td>
            </tr>
          ))}
          {a.config.mode === b.config.mode && (
            <>
              {values.map(([k, label]) => (
                <tr key={k}>
                  <td>{label}</td>
                  <td>{fmt(a.summary?.[k])}</td>
                  <td>{fmt(b.summary?.[k])}</td>
                </tr>
              ))}
              <tr>
                <td>Correctness</td>
                <td>{correctness(a)}</td>
                <td>{correctness(b)}</td>
              </tr>
              <tr>
                <td>Recovery · ms</td>
                <td>{fmt(a.recoveryMs)}</td>
                <td>{fmt(b.recoveryMs)}</td>
              </tr>
            </>
          )}
        </tbody>
      </table>
    </article>
  );
}
