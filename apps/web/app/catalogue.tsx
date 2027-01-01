"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Database, Search } from "lucide-react";
import { api } from "./state";
import "./catalogue.css";

type Brief = {
  id: number;
  title: string;
  module: string;
  difficulty: string;
  prerequisites: number[];
  objective: string;
  exercise: string;
  failure: string;
  evidence: string;
  status: string;
};

function StartLab() {
  return (
    <a className="cat-launch" href="#Playground">
      Open sharding lab
    </a>
  );
}

function FirstExperiment() {
  const [customer, setCustomer] = useState(41);
  return (
    <section className="cat-first" aria-labelledby="cat-first-title">
      <div>
        <h2 id="cat-first-title">Where does an order go?</h2>
        <p>
          Split one database into two smaller databases called shards. Try a
          customer ID to see how the router picks a shard. Then take one offline
          in the lab.
        </p>
        <div className="cat-start">
          <StartLab />
          <a className="cat-setup" href="#Database">
            Set up local data
          </a>
        </div>
      </div>
      <div className="cat-example">
        <fieldset>
          <legend>Try a customer ID</legend>
          {[40, 41, 42, 43].map((id) => (
            <button
              type="button"
              aria-pressed={customer === id}
              key={id}
              onClick={() => setCustomer(id)}
            >
              {id}
            </button>
          ))}
        </fieldset>
        <div
          className="cat-route"
          data-active={customer % 2}
          aria-hidden="true"
        >
          <svg viewBox="0 0 200 34" preserveAspectRatio="none">
            <path d="M100 0 V8 Q100 16 92 16 H58 Q50 16 50 24 V34" />
            <path d="M100 0 V8 Q100 16 108 16 H142 Q150 16 150 24 V34" />
          </svg>
          {[0, 1].map((shard) => (
            <div key={shard}>
              <Database size={18} />
              Shard {shard}
            </div>
          ))}
        </div>
        <div role="status">
          Customer {customer} has an {customer % 2 ? "odd" : "even"} ID, so
          their orders go to shard {customer % 2}.
        </div>
      </div>
    </section>
  );
}

function LabBrief({ lab, all }: { lab: Brief; all: Brief[] }) {
  const runnable = lab.id === 25;
  return (
    <details className="cat-lab">
      <summary>
        <span className="cat-id">{lab.id}</span>
        <span className="cat-title">{lab.title}</span>
        <span className="cat-level">{lab.difficulty}</span>
        <span className={runnable ? "cat-available" : "cat-status"}>
          {runnable ? "Try now" : "Planned"}
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div className="cat-brief">
        <p>{lab.objective}.</p>
        <dl>
          <dt>Before you start</dt>
          <dd>
            {lab.prerequisites
              .map((n) => all.find((b) => b.id === n)?.title ?? n)
              .join(", ") || "No prerequisites"}
          </dd>
          <dt>Build</dt>
          <dd>{lab.exercise}.</dd>
          <dt>Break</dt>
          <dd>{lab.failure}.</dd>
          <dt>Check</dt>
          <dd>{lab.evidence}.</dd>
        </dl>
        {runnable && (
          <a className="cat-launch" href="#Playground">
            Start this experiment
          </a>
        )}
      </div>
    </details>
  );
}

export function Catalogue() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const {
    data,
    error: labsError,
    refetch,
  } = useQuery({
    queryKey: ["labs"],
    queryFn: () => api<Brief[]>("/labs"),
    staleTime: 60_000,
  });
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const modules = Array.from(new Set(data?.map((entry) => entry.module)));
  const filtered = !!topic || !!terms.length;
  const results = (data ?? []).filter((lab) => {
    if (topic && lab.module !== topic) return false;
    const text = [
      lab.title,
      lab.module,
      lab.difficulty,
      lab.id === 25 ? "try now" : "planned",
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) =>
      /^#?\d+$/.test(term)
        ? Number(term.replace("#", "")) === lab.id
        : text.includes(term),
    );
  });
  function reset() {
    setQuery("");
    setTopic("");
    input.current?.focus();
  }
  return (
    <div className="cat-page">
      <h1>Lab catalogue</h1>
      <p className="cat-intro">
        Start with the sharding lab. The other topics have lesson plans you can
        read while the experiments are in development.
      </p>
      <FirstExperiment />
      <section aria-labelledby="cat-topics">
        <h2 id="cat-topics">Explore the curriculum</h2>
        <div className="cat-filters">
          <label className="cat-search">
            <Search size={19} aria-hidden="true" />
            <input
              ref={input}
              aria-label="Search labs"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topic, level or lab number"
            />
          </label>
          <select
            aria-label="Filter by module"
            value={topic}
            disabled={!data}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="">All modules</option>
            {modules.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        {labsError ? (
          <p role="alert">
            Couldn’t load the catalogue.{" "}
            <button type="button" onClick={() => refetch()}>
              Retry
            </button>
          </p>
        ) : !data ? (
          <p role="status">Loading the curriculum…</p>
        ) : (
          <>
            <div className="cat-count">
              <span role="status">
                {results.length} of {data.length} labs
              </span>
              {filtered && (
                <button type="button" onClick={reset}>
                  Clear filters
                </button>
              )}
            </div>
            {!results.length && (
              <p>
                No matches. Try a shorter search or choose a different module.
              </p>
            )}
            {modules.map((name) => {
              const group = results.filter((l) => l.module === name);
              if (!group.length) return null;
              const rows = group.map((lab) => (
                <LabBrief key={lab.id} all={data} lab={lab} />
              ));
              if (filtered)
                return (
                  <section className="cat-results" key={name}>
                    <h3>{name}</h3>
                    {rows}
                  </section>
                );
              return (
                <details className="cat-module" key={name}>
                  <summary>
                    <span>{name}</span>
                    <span>{group.length} labs</span>
                    <ChevronDown aria-hidden="true" size={20} />
                  </summary>
                  {rows}
                </details>
              );
            })}
          </>
        )}
      </section>
    </div>
  );
}
