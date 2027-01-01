"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Database, RefreshCw, RotateCcw } from "lucide-react";
import { Walkthrough } from "../../../packages/ui/Topology";
import { SeedCommand, useStore } from "./database";
import { api } from "./state";
import "./home.css";

type Backend = "postgres" | "sqlite";
type CustomerRecord = {
  name: string;
  customer: number;
  users: number;
  elapsedMs: number;
  plan: string;
  verifiedAt: string;
  orders: { id: number; product: string; amount: number; placed: string }[];
};

const fmt = (value: number) => value.toLocaleString("en-US");
const engineNames: Record<Backend, string> = {
  postgres: "PostgreSQL",
  sqlite: "SQLite",
};
const milestones = [
  { label: "1M", users: 1_000_000 },
  { label: "2M", users: 2_000_000 },
  { label: "3M", users: 3_000_000 },
  { label: "5M", users: 5_000_000 },
  { label: "10M", users: 10_000_000 },
] as const;

function OpeningDiagram() {
  return (
    <>
      <svg
        data-ts-wide=""
        viewBox="0 0 960 270"
        role="img"
        aria-label="Diagonal route from Customer 41 through the Orders API to Shard 1 out of four PostgreSQL shards."
      >
        <defs>
          <pattern
            id="home-dots-wide"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="12" cy="12" r="1.2" fill="var(--line)" />
          </pattern>
        </defs>
        <rect width="960" height="270" rx="12" fill="url(#home-dots-wide)" />
        <g fill="none" stroke="var(--line)" strokeWidth="2">
          <path d="M210 68 H356" stroke="var(--accent)" strokeWidth="2.5" />
          <path d="M524 68 C610 68 620 44 712 44" />
          <path
            d="M524 68 C610 68 620 108 712 108"
            stroke="var(--accent)"
            strokeWidth="2.5"
          />
          <path d="M524 68 C610 68 620 172 712 172" />
          <path d="M524 68 C610 68 620 232 712 232" />
        </g>
        <g transform="translate(40 36)">
          <rect
            width="170"
            height="64"
            rx="12"
            fill="var(--raised)"
            stroke="var(--line)"
            strokeWidth="1.5"
          />
          <text
            x="85"
            y="29"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="16"
            fontWeight="600"
          >
            Customer 41
          </text>
          <text
            x="85"
            y="49"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="13"
          >
            Order history request
          </text>
        </g>
        <g transform="translate(356 36)">
          <rect
            width="168"
            height="64"
            rx="12"
            fill="var(--raised)"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <text
            x="84"
            y="29"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="16"
            fontWeight="600"
          >
            Orders API
          </text>
          <text
            x="84"
            y="49"
            textAnchor="middle"
            fill="var(--accent)"
            fontSize="13"
          >
            41 % 4 = shard 1
          </text>
        </g>
        {[0, 1, 2, 3].map((shard) => {
          const y = 20 + shard * 64;
          const active = shard === 1;
          return (
            <g key={shard} transform={`translate(712 ${y})`}>
              <rect
                width="208"
                height="48"
                rx="10"
                fill="var(--raised)"
                stroke={active ? "var(--accent)" : "var(--line)"}
                strokeWidth={active ? "2" : "1.5"}
              />
              <text
                x="18"
                y="29"
                fill={active ? "var(--accent)" : "var(--ink)"}
                fontSize="15"
                fontWeight="600"
              >
                Shard {shard}
              </text>
              <text
                x="190"
                y="29"
                textAnchor="end"
                fill={active ? "var(--accent)" : "var(--muted)"}
                fontSize="13"
              >
                {active ? "Handles request" : "Idle"}
              </text>
            </g>
          );
        })}
      </svg>
      <svg
        data-ts-tall=""
        viewBox="0 0 360 320"
        role="img"
        aria-label="Route from Customer 41 through the Orders API to Shard 1 out of four shards."
      >
        <g fill="none" stroke="var(--line)" strokeWidth="2">
          <path d="M180 68 V112" stroke="var(--accent)" strokeWidth="2.5" />
          <path d="M180 176 V198 H56 V228" />
          <path
            d="M180 176 V198 H138 V228"
            stroke="var(--accent)"
            strokeWidth="2.5"
          />
          <path d="M180 176 V198 H222 V228" />
          <path d="M180 176 V198 H304 V228" />
        </g>
        <g transform="translate(80 12)">
          <rect
            width="200"
            height="56"
            rx="10"
            fill="var(--raised)"
            stroke="var(--line)"
            strokeWidth="1.5"
          />
          <text
            x="100"
            y="34"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="15"
            fontWeight="600"
          >
            Customer 41
          </text>
        </g>
        <g transform="translate(80 112)">
          <rect
            width="200"
            height="64"
            rx="10"
            fill="var(--raised)"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <text
            x="100"
            y="30"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="15"
            fontWeight="600"
          >
            Orders API
          </text>
          <text
            x="100"
            y="50"
            textAnchor="middle"
            fill="var(--accent)"
            fontSize="13"
          >
            41 % 4 = shard 1
          </text>
        </g>
        {[0, 1, 2, 3].map((shard) => {
          const x = 18 + shard * 82;
          const active = shard === 1;
          return (
            <g key={shard} transform={`translate(${x} 228)`}>
              <rect
                width="76"
                height="68"
                rx="10"
                fill="var(--raised)"
                stroke={active ? "var(--accent)" : "var(--line)"}
                strokeWidth={active ? "2" : "1.5"}
              />
              <text
                x="38"
                y="32"
                textAnchor="middle"
                fill={active ? "var(--accent)" : "var(--ink)"}
                fontSize="13"
                fontWeight="600"
              >
                Shard {shard}
              </text>
              <text
                x="38"
                y="52"
                textAnchor="middle"
                fill={active ? "var(--accent)" : "var(--muted)"}
                fontSize="11"
              >
                {active ? "Target" : "Idle"}
              </text>
            </g>
          );
        })}
      </svg>
    </>
  );
}

export function Home({ dark = false }: { dark?: boolean }) {
  const store = useStore();
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api<{ live: boolean; reason: string }>("/health"),
    staleTime: 15_000,
    retry: false,
  });

  const postgresReady = !!store.data?.postgres.ready;
  const sqliteReady = !!store.data?.sqlite.ready;
  const [selectedEngine, setSelectedEngine] = useState<Backend>();
  const activeEngine: Backend | null =
    selectedEngine && store.data?.[selectedEngine]?.ready
      ? selectedEngine
      : postgresReady
        ? "postgres"
        : sqliteReady
          ? "sqlite"
          : null;
  const activeStore = activeEngine ? store.data?.[activeEngine] : undefined;

  const [customerId, setCustomerId] = useState(41);
  const [draftId, setDraftId] = useState("41");
  const [shards, setShards] = useState(4);
  const [compareShards, setCompareShards] = useState(4);
  const [seedEngine, setSeedEngine] = useState<Backend>("sqlite");
  const [replay, setReplay] = useState(0);

  const maxCustomer = activeStore?.users ?? 1_000_000;
  const clampedCustomer = Math.min(Math.max(1, customerId), maxCustomer);
  const ownerShard = clampedCustomer % shards;

  const lookupQuery = useQuery({
    queryKey: ["home-lookup", activeEngine, clampedCustomer],
    queryFn: () =>
      api<CustomerRecord>(`/store/${activeEngine}/${clampedCustomer}`),
    enabled: !!activeEngine,
    staleTime: 10_000,
    retry: false,
  });

  const presets = [41, 42, ...(maxCustomer >= 1_000_001 ? [1_000_001] : [])];
  const verifiedSizes = new Set([
    ...(store.data?.sqlite.sizes ?? []),
    ...(store.data?.postgres.ready ? [store.data.postgres.users] : []),
  ]);
  const maxVerifiedUsers = Math.max(
    store.data?.postgres.ready ? store.data.postgres.users : 0,
    store.data?.sqlite.ready ? store.data.sqlite.users : 0,
  );

  function chooseCustomer(id: number) {
    setCustomerId(id);
    setDraftId(String(id));
  }

  return (
    <div className="home-page">
      {/* Section 1: Opening */}
      <section className="ts-terrain" aria-labelledby="home-title">
        <h1 className="title" id="home-title">
          Split a store across databases
        </h1>
        <p className="context">
          Route real customer orders across shards, stop one server mid-run, and
          see who can still check out.
        </p>
        <div className="action">
          <a className="ts-button" href="#Playground">
            <span>Open sharding lab</span>
          </a>
        </div>
        <div className="work">
          <OpeningDiagram />
        </div>
      </section>

      <div className="ts-flow">
        {/* Section 2: Scope / Real verified local dataset */}
        <section className="piece-2" aria-labelledby="home-scope">
          <h2 className="heading" id="home-scope">
            {activeStore && activeEngine
              ? `${fmt(activeStore.users)} customers and ${fmt(activeStore.orders)} orders verified locally`
              : "Seed one million real customers on your own machine"}
          </h2>
          <p className="context">
            {activeStore && activeEngine
              ? `Verified in ${engineNames[activeEngine]} with ${fmt(activeStore.products)} products on ${new Date(activeStore.verifiedAt!).toLocaleString()}. Every lookup below queries these real local rows. Experiment runs create separate disposable databases so faults cannot alter your store.`
              : "SystemLab ships with local SQLite and Docker PostgreSQL seed scripts. Seed 1M customers, grow to 2M or 10M without overwriting existing orders, and verify every row count and query plan right here."}
          </p>
        </section>

        {/* Section 3: Try it — Live routing + real customer lookup */}
        <section className="piece-3" aria-labelledby="home-try-title">
          <div className="work">
            <div className="home-panel">
              <div className="home-panel-head">
                <h3 id="home-try-title">
                  Customer {fmt(clampedCustomer)} routes to shard {ownerShard}
                </h3>
                <span className="mono">
                  {fmt(clampedCustomer)} % {shards} = {ownerShard}
                </span>
              </div>
              <div className="home-shards" aria-label="Shard assignment">
                {Array.from({ length: shards }, (_, i) => (
                  <div
                    key={i}
                    className="home-shard"
                    data-active={i === ownerShard}
                  >
                    <span>
                      <Database size={16} aria-hidden="true" /> Shard {i}
                    </span>
                    <span>{i === ownerShard ? "Selected" : "Idle"}</span>
                  </div>
                ))}
              </div>
              <div className="home-lookup-result" aria-live="polite">
                {!activeEngine ? (
                  <p>
                    No local database is verified yet. Run one of the seed
                    commands below to query real orders for customer{" "}
                    {fmt(clampedCustomer)}.
                  </p>
                ) : lookupQuery.isPending ? (
                  <p>
                    Querying customer {fmt(clampedCustomer)} in{" "}
                    {engineNames[activeEngine]}…
                  </p>
                ) : lookupQuery.error ? (
                  <p role="alert">
                    {(lookupQuery.error as Error).message}{" "}
                    <button
                      type="button"
                      onClick={() => lookupQuery.refetch()}
                    >
                      Retry lookup
                    </button>
                  </p>
                ) : lookupQuery.data ? (
                  <>
                    <div className="home-lookup-meta">
                      <strong>
                        {lookupQuery.data.name} ·{" "}
                        {lookupQuery.data.elapsedMs.toFixed(3)} ms in{" "}
                        {engineNames[activeEngine]}
                      </strong>
                      <span className="mono">
                        1 measured query across {fmt(lookupQuery.data.users)}{" "}
                        customers
                      </span>
                    </div>
                    <table>
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Product</th>
                          <th>Total</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lookupQuery.data.orders.map((order) => (
                          <tr key={order.id}>
                            <td>{fmt(order.id)}</td>
                            <td>{order.product}</td>
                            <td>${(order.amount / 100).toFixed(2)}</td>
                            <td>{order.placed}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <details>
                      <summary>Inspect real query plan</summary>
                      <pre data-lenis-prevent="">{lookupQuery.data.plan}</pre>
                    </details>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className="action">
            <div className="home-controls">
              <div className="home-control-group">
                <span>Try a customer ID</span>
                <div className="home-btn-row">
                  {presets.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={clampedCustomer === id}
                      onClick={() => chooseCustomer(id)}
                    >
                      {fmt(id)}
                    </button>
                  ))}
                </div>
              </div>
              <form
                className="home-custom-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(draftId);
                  if (
                    Number.isInteger(parsed) &&
                    parsed >= 1 &&
                    parsed <= maxCustomer
                  ) {
                    setCustomerId(parsed);
                  }
                }}
              >
                <label>
                  Any ID (1–{fmt(maxCustomer)})
                  <input
                    type="number"
                    min={1}
                    max={maxCustomer}
                    value={draftId}
                    onChange={(e) => setDraftId(e.target.value)}
                  />
                </label>
                <button type="submit">Query</button>
              </form>
              <div className="home-control-group">
                <span>Shard count</span>
                <div className="home-btn-row">
                  {[1, 2, 4].map((count) => (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={shards === count}
                      onClick={() => setShards(count)}
                    >
                      {count} {count === 1 ? "shard" : "shards"}
                    </button>
                  ))}
                </div>
              </div>
              {postgresReady && sqliteReady && (
                <div className="home-control-group">
                  <span>Local engine</span>
                  <div className="home-btn-row">
                    {(["postgres", "sqlite"] as const).map((engine) => (
                      <button
                        key={engine}
                        type="button"
                        aria-pressed={activeEngine === engine}
                        onClick={() => setSelectedEngine(engine)}
                      >
                        {engineNames[engine]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 4: Evidence — Seed 1M, 2M, ... 10M locally */}
        <section className="piece-4" aria-labelledby="home-seed-title">
          <h2 className="heading" id="home-seed-title">
            Grow the store step by step
          </h2>
          <div className="records">
            <div className="home-evidence">
              <div className="home-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Target</th>
                      <th>Customers</th>
                      <th>Products</th>
                      <th>Orders</th>
                      <th>Local status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {milestones.map((m) => {
                      const reached =
                        verifiedSizes.has(m.users) ||
                        maxVerifiedUsers >= m.users;
                      return (
                        <tr key={m.label}>
                          <td>{m.label}</td>
                          <td>{fmt(m.users)}</td>
                          <td>10,000</td>
                          <td>{fmt(m.users * 2)}</td>
                          <td className={reached ? "home-verified" : undefined}>
                            {reached ? "Verified locally" : "Ready to seed"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="home-seed-box">
                <div className="spread">
                  <div className="home-btn-row">
                    {(["sqlite", "postgres"] as const).map((engine) => (
                      <button
                        key={engine}
                        type="button"
                        aria-pressed={seedEngine === engine}
                        onClick={() => setSeedEngine(engine)}
                      >
                        {engine === "sqlite"
                          ? "SQLite (no Docker)"
                          : "Docker PostgreSQL"}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={store.isFetching}
                    onClick={() => store.refetch()}
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    {store.isFetching ? "Checking…" : "Refresh counts"}
                  </button>
                </div>
                <p>
                  {seedEngine === "sqlite"
                    ? "Run from the repository root in a second terminal. Each step keeps earlier customers and orders intact."
                    : "Start Docker Desktop first, then run from the repository root to seed PostgreSQL 17 on loopback port 55433."}
                </p>
                <SeedCommand
                  command={
                    seedEngine === "sqlite"
                      ? "npm run db:local -- 1M"
                      : "npm run db:seed -- 1M"
                  }
                />
                <SeedCommand
                  command={
                    seedEngine === "sqlite"
                      ? "npm run db:local -- 2M"
                      : "npm run db:seed -- 2M"
                  }
                />
                <SeedCommand
                  command={
                    seedEngine === "sqlite"
                      ? "npm run db:local -- verify"
                      : "npm run db:seed -- verify"
                  }
                />
                <p>
                  <a className="home-text-link" href="#Database">
                    Open the local database explorer
                  </a>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Exception — One shard goes offline */}
        <section className="piece-5" aria-labelledby="home-exception-title">
          <div className="other">
            <h2 className="heading" id="home-exception-title">
              When one shard fails
            </h2>
            <div className="home-exception-pair">
              <div className="home-exception-row" data-state="down">
                <strong>Customer 41 · Shard 1 offline</strong>
                <p>Order lookup fails until shard 1 recovers.</p>
              </div>
              <div className="home-exception-row">
                <strong>Customer 42 · Shard 2 online</strong>
                <p>Checkout and order history keep working normally.</p>
              </div>
            </div>
          </div>
          <p className="context">
            Sharding limits the blast radius of a database outage to the
            customers assigned to that shard. In the playground, you can stop
            any shard mid-run and watch failures and recovery in the run log.
          </p>
          <figure className="work home-walkthrough">
            <div className="spread">
              <span className="mono">Lab 25 · Fault walkthrough</span>
              <button
                type="button"
                className="quiet"
                onClick={() => setReplay((count) => count + 1)}
              >
                <RotateCcw size={15} aria-hidden="true" /> Replay
              </button>
            </div>
            <Walkthrough key={replay} dark={dark} />
            <figcaption className="sr-only">
              Shard 1 goes offline. Customer 41 loses access to orders while
              customer 42 can still use shard 2. Service resumes when shard 1
              returns.
            </figcaption>
          </figure>
        </section>

        {/* Section 6: Alternative — Single lookup vs global count at one scale */}
        <section className="piece-6" aria-labelledby="home-compare-title">
          <div className="heading home-compare-head">
            <h2 id="home-compare-title">Same shards, two different queries</h2>
            <div className="home-btn-row" role="group" aria-label="Cluster size">
              {[2, 4, 8].map((count) => (
                <button
                  key={count}
                  type="button"
                  aria-pressed={compareShards === count}
                  onClick={() => setCompareShards(count)}
                >
                  {count} shards
                </button>
              ))}
            </div>
          </div>
          <article className="work home-compare-card">
            <div>
              <h3>Single customer lookup</h3>
              <p>
                The router knows which shard owns customer 41 and sends one
                query.
              </p>
            </div>
            <code>SELECT * FROM orders WHERE customer_id = 41</code>
            <div className="home-compare-stat">1 of {compareShards} shards</div>
            <div className="home-bars" aria-hidden="true">
              {Array.from({ length: compareShards }, (_, i) => (
                <div
                  key={i}
                  className="home-bar"
                  data-lit={i === 41 % compareShards ? "true" : "false"}
                />
              ))}
            </div>
            <p>
              Adding shards shrinks each database and spreads point reads across
              more servers.
            </p>
          </article>
          <article className="other home-compare-card">
            <div>
              <h3>Global order count</h3>
              <p>
                No single shard holds every customer, so the API must ask every
                database.
              </p>
            </div>
            <code>SELECT count(*) FROM orders</code>
            <div className="home-compare-stat">
              {compareShards} of {compareShards} shards
            </div>
            <div className="home-bars" aria-hidden="true">
              {Array.from({ length: compareShards }, (_, i) => (
                <div key={i} className="home-bar" data-lit="warn" />
              ))}
            </div>
            <p>
              Tail latency follows the slowest shard, and one unavailable shard
              prevents an exact total.
            </p>
          </article>
        </section>

        {/* Section 7: Consequence — Simulation vs Live infrastructure */}
        <section className="piece-7" aria-labelledby="home-limits-title">
          <div className="work home-band">
            <div className="home-band-inner">
              <div>
                <h3 id="home-limits-title">Simulation mode</h3>
                <p>
                  Runs immediately in this browser and API server with no Docker
                  requirement. Estimates latency, throughput, and partial outage
                  effects from the same deterministic workload seed.
                </p>
                <p className="home-status-line">
                  Ready now · Clearly labeled as simulated results
                </p>
              </div>
              <div>
                <h3>Live Docker PostgreSQL mode</h3>
                <p>
                  Provisions isolated PostgreSQL 17 shards, optional Redis
                  cache, and k6 traffic locally, then measures real response
                  times, query plans, and recovery behavior before cleaning up.
                </p>
                <p className="home-status-line">
                  {health.isPending
                    ? "Checking local Docker availability…"
                    : health.data?.live
                      ? "Docker live runner is reachable on this host"
                      : health.data?.reason ||
                        "Requires Docker Compose v2 and a reachable local daemon"}
                </p>
              </div>
            </div>
          </div>
          <p className="context">
            SystemLab keeps simulated estimates and measured database runs
            strictly separate. You cannot compare a simulated run against a live
            run as if they came from the same system.
          </p>
        </section>

        {/* Section 8: Continue */}
        <section className="piece-8" aria-labelledby="home-continue-title">
          <h2 className="heading" id="home-continue-title">
            Test one change at a time
          </h2>
          <p className="context">
            Run a baseline with one database, switch to two shards with the same
            seed and traffic, and check latency, failed requests, and order
            correctness side by side.
          </p>
          <div className="action home-continue-actions">
            <a className="ts-button" href="#Playground">
              <span>Start the sharding lab</span>
            </a>
            <a className="home-text-link" href="#Catalogue">
              Browse all 100 labs
            </a>
            <a className="home-text-link" href="#Database">
              Open local database
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
