"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  Play,
  Search,
  X,
} from "lucide-react";
import { defaults } from "../../../packages/contracts";
import { PLAYBOOK_LIBRARY } from "../../../packages/contracts/playbooks/index";
import type {
  CaseDomain,
  CaseStudy,
  Playbook,
  PlaybookLibrary,
  Region,
} from "../../../packages/contracts/playbooks";
import { api } from "./state";
import "./playbooks.css";

type ViewMode = "playbooks" | "teams" | "cases";
type Difficulty = CaseStudy["difficulty"];

const PAGE_SIZE = 10;
const DIFFICULTIES: Difficulty[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
];

function tokenize(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function matchesTerms(haystack: string, terms: string[]): boolean {
  if (!terms.length) return true;
  const lower = haystack.toLowerCase();
  return terms.every((term) => lower.includes(term));
}

function playbookSearchText(playbook: Playbook): string {
  return [
    playbook.number,
    `#${playbook.number}`,
    playbook.title,
    playbook.problem,
    playbook.domain,
  ].join(" ");
}

function caseSearchText(item: CaseStudy): string {
  return [
    item.title,
    item.company,
    item.region,
    item.domain,
    item.difficulty,
    item.summary,
    item.pickWhen,
    item.architectureConcept,
    item.tradeoff,
    item.failureMode,
    item.metricsToWatch.join(" "),
    item.blogTitle,
  ].join(" ");
}

function formatPreset(item: CaseStudy): string {
  const shards = item.preset?.shards ?? defaults.shards;
  const pattern = item.preset?.pattern ?? defaults.pattern;
  const rps = item.preset?.rps ?? defaults.rps;
  return `${shards} shards · ${pattern} · ${rps} req/s`;
}

function CaseCard({
  item,
  playbook,
  showPlaybookContext,
  onOpenPlaybook,
  onLoadCase,
}: {
  item: CaseStudy;
  playbook?: Playbook;
  showPlaybookContext?: boolean;
  onOpenPlaybook?: (playbookId: string) => void;
  onLoadCase: (item: CaseStudy) => void;
}) {
  return (
    <article className="pb-card">
      <header className="pb-card-head">
        <div className="pb-card-meta">
          <span className="pb-company">{item.company}</span>
          <span className="pb-pill">{item.region}</span>
          <span
            className="pb-diff"
            data-level={item.difficulty.toLowerCase()}
          >
            {item.difficulty}
          </span>
          {showPlaybookContext && playbook && onOpenPlaybook && (
            <button
              type="button"
              className="pb-context-link"
              onClick={() => onOpenPlaybook(playbook.id)}
            >
              Playbook {playbook.number} · {playbook.domain}
            </button>
          )}
        </div>
        <h3 className="pb-card-title">{item.title}</h3>
        {item.summary && <p className="pb-card-summary">{item.summary}</p>}
      </header>

      <div className="pb-pick">
        <span className="pb-pick-label">Pick this when</span>
        <p className="pb-pick-text">{item.pickWhen}</p>
      </div>

      <dl className="pb-specs">
        <div className="pb-spec">
          <dt>Architecture concept</dt>
          <dd>{item.architectureConcept}</dd>
        </div>
        <div className="pb-spec">
          <dt>Key trade-off</dt>
          <dd>{item.tradeoff}</dd>
        </div>
        <div className="pb-spec">
          <dt>Failure mode</dt>
          <dd>{item.failureMode}</dd>
        </div>
        <div className="pb-spec">
          <dt>Metrics to watch</dt>
          <dd className="pb-metrics">{item.metricsToWatch.join(" · ")}</dd>
        </div>
      </dl>

      <footer className="pb-card-footer">
        <div className="pb-card-actions">
          <button
            type="button"
            className="pb-load-btn"
            onClick={() => onLoadCase(item)}
          >
            <Play size={15} aria-hidden="true" />
            <span>Load in Playground</span>
          </button>
          <a
            className="pb-source-link"
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{item.blogTitle}</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
        <span className="pb-preset" title="Playground preset configuration">
          {formatPreset(item)}
        </span>
      </footer>
    </article>
  );
}

export function Playbooks({
  onLoadCase,
  initialPlaybookId,
}: {
  onLoadCase: (item: CaseStudy) => void;
  initialPlaybookId?: string;
}) {
  const [view, setView] = useState<ViewMode>("playbooks");

  // Playbooks view state
  const [pbQuery, setPbQuery] = useState("");
  const [pbDomain, setPbDomain] = useState<CaseDomain | "">("");
  const [pbPage, setPbPage] = useState(() => {
    if (!initialPlaybookId) return 0;
    const idx = PLAYBOOK_LIBRARY.playbooks.findIndex(
      (p) => p.id === initialPlaybookId,
    );
    return idx >= 0 ? Math.floor(idx / PAGE_SIZE) : 0;
  });
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<string>(
    initialPlaybookId ?? "",
  );
  const [showAllInPlaybook, setShowAllInPlaybook] = useState(false);

  // Teams view state
  const [teamQuery, setTeamQuery] = useState("");
  const [selectedTeamName, setSelectedTeamName] = useState<string>("");

  // All cases view state
  const [allQuery, setAllQuery] = useState("");
  const [allDomain, setAllDomain] = useState<CaseDomain | "">("");
  const [allRegion, setAllRegion] = useState<Region | "">("");
  const [allDifficulty, setAllDifficulty] = useState<Difficulty | "">("");

  const detailRef = useRef<HTMLElement>(null);
  const teamDetailRef = useRef<HTMLElement>(null);

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["playbooks"],
    queryFn: () =>
      api<PlaybookLibrary>("/playbooks").catch(() => PLAYBOOK_LIBRARY),
    staleTime: 60_000,
  });

  const playbooks = useMemo(() => data?.playbooks ?? [], [data]);
  const cases = useMemo(() => data?.cases ?? [], [data]);

  useEffect(() => {
    if (!initialPlaybookId) return;
    setView("playbooks");
    setPbQuery("");
    setPbDomain("");
    setShowAllInPlaybook(false);
    setSelectedPlaybookId(initialPlaybookId);
    const list = playbooks.length ? playbooks : PLAYBOOK_LIBRARY.playbooks;
    const idx = list.findIndex((p) => p.id === initialPlaybookId);
    if (idx >= 0) {
      setPbPage(Math.floor(idx / PAGE_SIZE));
    }
  }, [initialPlaybookId, playbooks]);

  const playbookById = useMemo(() => {
    const map = new Map<string, Playbook>();
    for (const pb of playbooks) map.set(pb.id, pb);
    return map;
  }, [playbooks]);

  const casesByPlaybook = useMemo(() => {
    const map = new Map<string, CaseStudy[]>();
    for (const item of cases) {
      const list = map.get(item.playbookId);
      if (list) list.push(item);
      else map.set(item.playbookId, [item]);
    }
    return map;
  }, [cases]);

  const domains = useMemo(() => {
    const seen = new Set<CaseDomain>();
    for (const pb of playbooks) seen.add(pb.domain);
    for (const item of cases) seen.add(item.domain);
    return Array.from(seen);
  }, [playbooks, cases]);

  const regions = useMemo(() => {
    const seen = new Set<Region>();
    for (const item of cases) seen.add(item.region);
    return Array.from(seen);
  }, [cases]);

  // View 1: Filtered Playbooks
  const pbTerms = useMemo(() => tokenize(pbQuery), [pbQuery]);

  const filteredPlaybooks = useMemo(() => {
    return playbooks.filter((pb) => {
      if (pbDomain && pb.domain !== pbDomain) return false;
      if (!pbTerms.length) return true;
      if (matchesTerms(playbookSearchText(pb), pbTerms)) return true;
      const pbCases = casesByPlaybook.get(pb.id) ?? [];
      return pbCases.some((c) => matchesTerms(caseSearchText(c), pbTerms));
    });
  }, [playbooks, pbDomain, pbTerms, casesByPlaybook]);

  const totalPages = Math.max(1, Math.ceil(filteredPlaybooks.length / PAGE_SIZE));
  const safePage = Math.min(pbPage, totalPages - 1);
  const pageStart = safePage * PAGE_SIZE;
  const pagedPlaybooks = filteredPlaybooks.slice(
    pageStart,
    pageStart + PAGE_SIZE,
  );
  const rangeStart = filteredPlaybooks.length ? pageStart + 1 : 0;
  const rangeEnd = Math.min(
    pageStart + PAGE_SIZE,
    filteredPlaybooks.length,
  );

  const activePlaybook = useMemo(() => {
    if (!filteredPlaybooks.length) return undefined;
    return (
      filteredPlaybooks.find((pb) => pb.id === selectedPlaybookId) ??
      pagedPlaybooks[0] ??
      filteredPlaybooks[0]
    );
  }, [filteredPlaybooks, pagedPlaybooks, selectedPlaybookId]);

  const activePlaybookCases = useMemo(() => {
    if (!activePlaybook) return { all: [] as CaseStudy[], shown: [] as CaseStudy[], subset: false };
    const all = casesByPlaybook.get(activePlaybook.id) ?? [];
    if (!pbTerms.length || showAllInPlaybook) {
      return { all, shown: all, subset: false };
    }
    if (matchesTerms(playbookSearchText(activePlaybook), pbTerms)) {
      return { all, shown: all, subset: false };
    }
    const matching = all.filter((c) => matchesTerms(caseSearchText(c), pbTerms));
    if (matching.length > 0 && matching.length < all.length) {
      return { all, shown: matching, subset: true };
    }
    return { all, shown: all, subset: false };
  }, [activePlaybook, casesByPlaybook, pbTerms, showAllInPlaybook]);

  // View 2: Teams directory
  const teams = useMemo(() => {
    const grouped = new Map<
      string,
      { name: string; regions: Region[]; domains: CaseDomain[]; cases: CaseStudy[] }
    >();
    for (const item of cases) {
      const existing = grouped.get(item.company);
      if (existing) {
        existing.cases.push(item);
        if (!existing.regions.includes(item.region)) {
          existing.regions.push(item.region);
        }
        if (!existing.domains.includes(item.domain)) {
          existing.domains.push(item.domain);
        }
      } else {
        grouped.set(item.company, {
          name: item.company,
          regions: [item.region],
          domains: [item.domain],
          cases: [item],
        });
      }
    }
    return Array.from(grouped.values()).sort(
      (a, b) => b.cases.length - a.cases.length || a.name.localeCompare(b.name),
    );
  }, [cases]);

  const teamTerms = useMemo(() => tokenize(teamQuery), [teamQuery]);
  const filteredTeams = useMemo(() => {
    if (!teamTerms.length) return teams;
    return teams.filter((team) =>
      matchesTerms(
        [team.name, team.regions.join(" "), team.domains.join(" ")].join(" "),
        teamTerms,
      ),
    );
  }, [teams, teamTerms]);

  const activeTeam = useMemo(() => {
    if (!filteredTeams.length) return undefined;
    return (
      filteredTeams.find((team) => team.name === selectedTeamName) ??
      filteredTeams[0]
    );
  }, [filteredTeams, selectedTeamName]);

  // View 3: All 100 cases
  const allTerms = useMemo(() => tokenize(allQuery), [allQuery]);
  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      if (allDomain && item.domain !== allDomain) return false;
      if (allRegion && item.region !== allRegion) return false;
      if (allDifficulty && item.difficulty !== allDifficulty) return false;
      if (!allTerms.length) return true;
      const pb = playbookById.get(item.playbookId);
      const text = pb
        ? `${caseSearchText(item)} ${pb.number} ${pb.title}`
        : caseSearchText(item);
      return matchesTerms(text, allTerms);
    });
  }, [cases, allDomain, allRegion, allDifficulty, allTerms, playbookById]);

  const hasAllFilters = Boolean(
    allQuery.trim() || allDomain || allRegion || allDifficulty,
  );

  function scrollToPanelOnMobile(node: HTMLElement | null) {
    if (!node || typeof window === "undefined") return;
    if (window.innerWidth > 920) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({
      behavior: reduced ? "instant" : "smooth",
      block: "start",
    });
  }

  function handleSelectPlaybook(id: string) {
    setSelectedPlaybookId(id);
    setShowAllInPlaybook(false);
    scrollToPanelOnMobile(detailRef.current);
  }

  function handleOpenPlaybookFromCase(playbookId: string) {
    setPbQuery("");
    setPbDomain("");
    setShowAllInPlaybook(false);
    const idx = playbooks.findIndex((p) => p.id === playbookId);
    if (idx >= 0) {
      setPbPage(Math.floor(idx / PAGE_SIZE));
    }
    setSelectedPlaybookId(playbookId);
    setView("playbooks");
  }

  function handleSelectTeam(name: string) {
    setSelectedTeamName(name);
    scrollToPanelOnMobile(teamDetailRef.current);
  }

  function resetPlaybookFilters() {
    setPbQuery("");
    setPbDomain("");
    setPbPage(0);
    setShowAllInPlaybook(false);
  }

  function resetAllCaseFilters() {
    setAllQuery("");
    setAllDomain("");
    setAllRegion("");
    setAllDifficulty("");
  }

  const totalPlaybooks = playbooks.length || 20;
  const totalCases = cases.length || 100;

  return (
    <div className="pb-page">
      <header className="pb-header">
        <div className="pb-header-copy">
          <h1>System design playbooks</h1>
          <p className="pb-intro">
            {totalPlaybooks} real-world failure playbooks backed by {totalCases}{" "}
            global engineering case studies from Anthropic, Airbnb, OpenAI,
            DeepSeek, Stripe, Netflix, Discord, Cloudflare, Uber, Meta, AWS, and
            more. Pick a pattern and load its preset directly into the
            Playground.
          </p>
        </div>

        <div className="pb-modes" role="group" aria-label="Library view">
          <button
            type="button"
            className="pb-mode-btn"
            aria-pressed={view === "playbooks"}
            onClick={() => setView("playbooks")}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>Playbooks</span>
          </button>
          <button
            type="button"
            className="pb-mode-btn"
            aria-pressed={view === "teams"}
            onClick={() => setView("teams")}
          >
            <Building2 size={15} aria-hidden="true" />
            <span>Teams</span>
          </button>
          <button
            type="button"
            className="pb-mode-btn"
            aria-pressed={view === "cases"}
            onClick={() => setView("cases")}
          >
            <Layers size={15} aria-hidden="true" />
            <span>All {totalCases} cases</span>
          </button>
        </div>
      </header>

      {error ? (
        <div className="pb-state pb-error" role="alert">
          <p>
            Couldn&rsquo;t load the playbooks library.{" "}
            {error instanceof Error ? error.message : ""}
          </p>
          <button type="button" onClick={() => refetch()}>
            Retry
          </button>
        </div>
      ) : isPending || !data ? (
        <div className="pb-state" role="status">
          Loading playbooks and case studies…
        </div>
      ) : view === "playbooks" ? (
        <div className="pb-split">
          <aside
            className="pb-rail"
            aria-label="Playbook index"
            data-lenis-prevent=""
          >
            <div className="pb-rail-controls">
              <label className="pb-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Filter playbooks or companies"
                  value={pbQuery}
                  onChange={(e) => {
                    setPbQuery(e.target.value);
                    setPbPage(0);
                    setShowAllInPlaybook(false);
                  }}
                  placeholder="Filter playbooks or companies..."
                />
                {pbQuery && (
                  <button
                    type="button"
                    className="pb-clear-input"
                    aria-label="Clear search"
                    onClick={() => {
                      setPbQuery("");
                      setPbPage(0);
                      setShowAllInPlaybook(false);
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </label>

              <select
                className="pb-select"
                aria-label="Filter playbooks by domain"
                value={pbDomain}
                onChange={(e) => {
                  setPbDomain(e.target.value as CaseDomain | "");
                  setPbPage(0);
                }}
              >
                <option value="">All domains</option>
                {domains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>

            {pagedPlaybooks.length === 0 ? (
              <div className="pb-rail-empty">
                <p>No playbooks match your current filter.</p>
                <button
                  type="button"
                  className="pb-link-btn"
                  onClick={resetPlaybookFilters}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <ul className="pb-rail-list">
                {pagedPlaybooks.map((pb) => {
                  const count = casesByPlaybook.get(pb.id)?.length ?? 0;
                  const isActive = activePlaybook?.id === pb.id;
                  return (
                    <li key={pb.id} className="pb-rail-row">
                      <button
                        type="button"
                        className="pb-rail-item"
                        aria-pressed={isActive}
                        onClick={() => handleSelectPlaybook(pb.id)}
                      >
                        <span className="pb-rail-num">{pb.number}</span>
                        <span className="pb-rail-body">
                          <span className="pb-rail-title">{pb.title}</span>
                          <span className="pb-rail-meta">
                            <span>
                              {count}{" "}
                              {count === 1 ? "perspective" : "perspectives"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{pb.domain}</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="pb-pager">
              <span className="pb-pager-count" role="status">
                {filteredPlaybooks.length
                  ? `${rangeStart}–${rangeEnd} of ${filteredPlaybooks.length}`
                  : "0 of 0"}
              </span>
              <div className="pb-pager-btns">
                <button
                  type="button"
                  className="pb-pager-btn"
                  disabled={safePage === 0}
                  onClick={() => setPbPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous page of playbooks"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  className="pb-pager-btn"
                  disabled={safePage >= totalPages - 1}
                  onClick={() =>
                    setPbPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  aria-label="Next page of playbooks"
                >
                  <span>Next</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </aside>

          <section
            ref={detailRef}
            className="pb-detail"
            aria-labelledby={activePlaybook ? "pb-detail-title" : undefined}
          >
            {activePlaybook ? (
              <>
                <header className="pb-detail-head">
                  <div className="pb-detail-meta">
                    <span className="pb-num-pill">
                      Playbook {activePlaybook.number}
                    </span>
                    <span className="pb-pill">{activePlaybook.domain}</span>
                    <span className="pb-count-text">
                      {activePlaybookCases.all.length}{" "}
                      {activePlaybookCases.all.length === 1
                        ? "perspective"
                        : "perspectives"}
                    </span>
                  </div>
                  <h2 id="pb-detail-title">{activePlaybook.title}</h2>
                  <p className="pb-problem">{activePlaybook.problem}</p>
                  {activePlaybookCases.subset && (
                    <div className="pb-subset-bar" role="status">
                      <span>
                        Showing {activePlaybookCases.shown.length} matching of{" "}
                        {activePlaybookCases.all.length} perspectives for
                        &ldquo;{pbQuery.trim()}&rdquo;
                      </span>
                      <button
                        type="button"
                        className="pb-link-btn"
                        onClick={() => setShowAllInPlaybook(true)}
                      >
                        Show all {activePlaybookCases.all.length}
                      </button>
                    </div>
                  )}
                </header>

                <div className="pb-cases">
                  {activePlaybookCases.shown.map((item) => (
                    <CaseCard
                      key={item.id}
                      item={item}
                      onLoadCase={onLoadCase}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="pb-empty-detail">
                <h2>No matching playbooks</h2>
                <p>
                  Try broadening your search or switching back to all domains.
                </p>
                <button
                  type="button"
                  className="pb-load-btn"
                  onClick={resetPlaybookFilters}
                >
                  Clear filters
                </button>
              </div>
            )}
          </section>
        </div>
      ) : view === "teams" ? (
        <div className="pb-split">
          <aside
            className="pb-rail"
            aria-label="Engineering teams directory"
            data-lenis-prevent=""
          >
            <div className="pb-rail-controls">
              <label className="pb-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Filter teams or regions"
                  value={teamQuery}
                  onChange={(e) => setTeamQuery(e.target.value)}
                  placeholder="Filter teams or regions..."
                />
                {teamQuery && (
                  <button
                    type="button"
                    className="pb-clear-input"
                    aria-label="Clear team search"
                    onClick={() => setTeamQuery("")}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </label>
              <div className="pb-rail-summary" role="status">
                {filteredTeams.length} of {teams.length} teams · sorted by case
                count
              </div>
            </div>

            {filteredTeams.length === 0 ? (
              <div className="pb-rail-empty">
                <p>No teams match &ldquo;{teamQuery.trim()}&rdquo;.</p>
                <button
                  type="button"
                  className="pb-link-btn"
                  onClick={() => setTeamQuery("")}
                >
                  Clear search
                </button>
              </div>
            ) : (
              <ul
                className="pb-rail-list pb-rail-list--teams"
                data-lenis-prevent=""
              >
                {filteredTeams.map((team) => {
                  const isActive = activeTeam?.name === team.name;
                  return (
                    <li key={team.name} className="pb-rail-row">
                      <button
                        type="button"
                        className="pb-team-item"
                        aria-pressed={isActive}
                        onClick={() => handleSelectTeam(team.name)}
                      >
                        <span className="pb-team-main">
                          <span className="pb-rail-title">{team.name}</span>
                          <span className="pb-rail-meta">
                            {team.regions.join(" · ")}
                          </span>
                        </span>
                        <span className="pb-team-count">
                          {team.cases.length}{" "}
                          {team.cases.length === 1 ? "case" : "cases"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <section
            ref={teamDetailRef}
            className="pb-detail"
            aria-labelledby={activeTeam ? "pb-team-title" : undefined}
          >
            {activeTeam ? (
              <>
                <header className="pb-detail-head">
                  <div className="pb-detail-meta">
                    <span className="pb-num-pill">
                      {activeTeam.cases.length}{" "}
                      {activeTeam.cases.length === 1
                        ? "case study"
                        : "case studies"}
                    </span>
                    {activeTeam.regions.map((region) => (
                      <span className="pb-pill" key={region}>
                        {region}
                      </span>
                    ))}
                  </div>
                  <h2 id="pb-team-title">{activeTeam.name}</h2>
                  <p className="pb-problem">
                    Engineering architectures across{" "}
                    {activeTeam.domains.join(", ")}.
                  </p>
                </header>

                <div className="pb-cases">
                  {activeTeam.cases.map((item) => (
                    <CaseCard
                      key={item.id}
                      item={item}
                      playbook={playbookById.get(item.playbookId)}
                      showPlaybookContext
                      onOpenPlaybook={handleOpenPlaybookFromCase}
                      onLoadCase={onLoadCase}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="pb-empty-detail">
                <h2>No matching teams</h2>
                <p>Try a different company name or region.</p>
                <button
                  type="button"
                  className="pb-load-btn"
                  onClick={() => setTeamQuery("")}
                >
                  Clear search
                </button>
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="pb-all" aria-label="All case studies">
          <div className="pb-all-filters">
            <label className="pb-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search all case studies"
                value={allQuery}
                onChange={(e) => setAllQuery(e.target.value)}
                placeholder="Search companies, titles, concepts, failure modes..."
              />
              {allQuery && (
                <button
                  type="button"
                  className="pb-clear-input"
                  aria-label="Clear case search"
                  onClick={() => setAllQuery("")}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </label>

            <select
              className="pb-select"
              aria-label="Filter case studies by domain"
              value={allDomain}
              onChange={(e) => setAllDomain(e.target.value as CaseDomain | "")}
            >
              <option value="">All domains</option>
              {domains.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </select>

            <select
              className="pb-select"
              aria-label="Filter case studies by region"
              value={allRegion}
              onChange={(e) => setAllRegion(e.target.value as Region | "")}
            >
              <option value="">All regions</option>
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>

            <select
              className="pb-select"
              aria-label="Filter case studies by difficulty"
              value={allDifficulty}
              onChange={(e) =>
                setAllDifficulty(e.target.value as Difficulty | "")
              }
            >
              <option value="">All difficulties</option>
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div className="pb-all-meta">
            <span role="status">
              {filteredCases.length} of {cases.length} case studies
            </span>
            {hasAllFilters && (
              <button
                type="button"
                className="pb-link-btn"
                onClick={resetAllCaseFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {filteredCases.length === 0 ? (
            <div className="pb-empty-detail">
              <h2>No matching case studies</h2>
              <p>
                Adjust your search or clear one of the domain, region, or
                difficulty filters.
              </p>
              <button
                type="button"
                className="pb-load-btn"
                onClick={resetAllCaseFilters}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="pb-cases">
              {filteredCases.map((item) => (
                <CaseCard
                  key={item.id}
                  item={item}
                  playbook={playbookById.get(item.playbookId)}
                  showPlaybookContext
                  onOpenPlaybook={handleOpenPlaybookFromCase}
                  onLoadCase={onLoadCase}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
