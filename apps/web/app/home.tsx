"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Database,
  ExternalLink,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
} from "lucide-react";
import { defaults } from "../../../packages/contracts";
import catalogueData from "../../../packages/contracts/catalogue.json";
import {
  CASE_STUDIES,
  PLAYBOOKS,
  type CaseDomain,
  type CaseStudy,
  type Playbook,
  type Region,
} from "../../../packages/contracts/playbooks/index";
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

type CatalogueLab = {
  id: number;
  title: string;
  module: string;
  difficulty: string;
  status: string;
};

const CATALOGUE = catalogueData as CatalogueLab[];

const fmt = (value: number) => value.toLocaleString("en-US");

const ENGINE_NAMES: Record<Backend, string> = {
  postgres: "PostgreSQL",
  sqlite: "SQLite",
};

const MILESTONES = [
  { label: "1M", users: 1_000_000 },
  { label: "2M", users: 2_000_000 },
  { label: "3M", users: 3_000_000 },
  { label: "5M", users: 5_000_000 },
  { label: "10M", users: 10_000_000 },
] as const;

const HERO_SLUGS = [
  "anthropic-prompt-caching-prefix-reuse",
  "airbnb-mussel-derived-kv-store",
  "stripe-idempotent-payment-apis",
  "netflix-evcache-multi-region-replication",
] as const;

const HERO_SHORT_LABELS: Record<string, { company: string; tag: string }> = {
  "anthropic-prompt-caching-prefix-reuse": {
    company: "Anthropic",
    tag: "Prompt Caching",
  },
  "airbnb-mussel-derived-kv-store": {
    company: "Airbnb",
    tag: "Mussel KV",
  },
  "stripe-idempotent-payment-apis": {
    company: "Stripe",
    tag: "Idempotency",
  },
  "netflix-evcache-multi-region-replication": {
    company: "Netflix",
    tag: "EVCache",
  },
};

const SEARCH_EXAMPLES = [
  "Anthropic",
  "Airbnb",
  "idempotency",
  "KV cache",
  "Lab 25",
] as const;

const FEATURED_TEAM_PRIORITY = new Map(
  [
    "Anthropic",
    "Airbnb",
    "OpenAI",
    "DeepSeek",
    "Meta",
    "Netflix",
    "Stripe",
    "Discord",
    "Cloudflare",
    "Uber",
    "Shopify",
    "Notion",
    "Figma",
    "Razorpay",
    "Nubank",
    "Grab",
    "ByteDance (TikTok)",
    "AWS",
    "Google",
    "Google DeepMind",
    "GitHub",
    "DoorDash",
    "Pinterest",
    "Slack",
  ].map((name, idx) => [name, idx]),
);

function formatPreset(item: CaseStudy) {
  const shards = item.preset?.shards ?? defaults.shards;
  const pattern = item.preset?.pattern ?? defaults.pattern;
  const rps = item.preset?.rps ?? defaults.rps;
  const cache = item.preset?.cache ?? defaults.cache;
  return { shards, pattern, rps, cache };
}

function HeroTopologyDiagram({ slug }: { slug: string }) {
  if (slug === "anthropic-prompt-caching-prefix-reuse") {
    return (
      <svg
        className="hl-svg"
        viewBox="0 0 640 272"
        role="img"
        aria-label="Anthropic Prompt Caching topology: requests enter a prefix hash router; matching prefixes reuse tiered KV cache tensors while cold suffixes run prefill compute before token decode."
      >
        <defs>
          <pattern
            id="hl-grid-anthropic"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="12" cy="12" r="1.1" fill="var(--line)" />
          </pattern>
        </defs>
        <rect width="640" height="272" rx="12" fill="url(#hl-grid-anthropic)" />

        <g fill="none" stroke="var(--line)" strokeWidth="2">
          <path d="M138 136 H184" stroke="var(--accent)" strokeWidth="2.4" />
          <path
            d="M324 114 C354 114 358 72 390 72"
            stroke="var(--accent)"
            strokeWidth="2.4"
          />
          <path d="M324 158 C354 158 358 200 390 200" strokeDasharray="5 4" />
          <path
            d="M526 72 C552 72 556 122 576 122"
            stroke="var(--accent)"
            strokeWidth="2.4"
          />
          <path d="M526 200 C552 200 556 150 576 150" />
        </g>

        <g transform="translate(20 100)">
          <rect
            width="118"
            height="72"
            rx="10"
            fill="var(--raised)"
            stroke="var(--line)"
            strokeWidth="1.5"
          />
          <text x="59" y="31" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            API Prompt
          </text>
          <text x="59" y="51" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            Marked prefix
          </text>
        </g>

        <g transform="translate(184 96)">
          <rect
            width="140"
            height="80"
            rx="10"
            fill="var(--raised)"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <text x="70" y="33" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Prefix Router
          </text>
          <text x="70" y="53" textAnchor="middle" fill="var(--accent)" fontSize="11.5">
            Hash breakpoint
          </text>
        </g>

        <g transform="translate(390 36)">
          <rect
            width="136"
            height="72"
            rx="10"
            fill="var(--raised)"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          <text x="68" y="30" textAnchor="middle" fill="var(--accent)" fontSize="13.5" fontWeight="600">
            Tiered KV Cache
          </text>
          <text x="68" y="50" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            Hit · sliding TTL
          </text>
        </g>

        <g transform="translate(390 164)">
          <rect
            width="136"
            height="72"
            rx="10"
            fill="var(--raised)"
            stroke="var(--danger)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text x="68" y="30" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Prefill Compute
          </text>
          <text x="68" y="50" textAnchor="middle" fill="var(--danger)" fontSize="11.5">
            Miss · cold suffix
          </text>
        </g>

        <g transform="translate(576 98)">
          <rect
            width="48"
            height="76"
            rx="10"
            fill="var(--raised)"
            stroke="var(--line)"
            strokeWidth="1.5"
          />
          <text
            x="24"
            y="42"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="600"
            transform="rotate(-90 24 38)"
          >
            Decode
          </text>
        </g>
      </svg>
    );
  }

  if (slug === "airbnb-mussel-derived-kv-store") {
    return (
      <svg
        className="hl-svg"
        viewBox="0 0 640 272"
        role="img"
        aria-label="Airbnb Mussel topology: Spark snapshots and live events write through a 1,024-partition Kafka WAL to leaderless HRegion shards coordinated by Apache Helix."
      >
        <defs>
          <pattern
            id="hl-grid-airbnb"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="12" cy="12" r="1.1" fill="var(--line)" />
          </pattern>
        </defs>
        <rect width="640" height="272" rx="12" fill="url(#hl-grid-airbnb)" />

        <g fill="none" stroke="var(--line)" strokeWidth="2">
          <path d="M148 76 C176 76 180 120 206 120" stroke="var(--accent)" strokeWidth="2.2" />
          <path d="M148 196 C176 196 180 152 206 152" stroke="var(--accent)" strokeWidth="2.2" />
          <path d="M350 136 C392 136 398 52 444 52" stroke="var(--accent)" strokeWidth="2.2" />
          <path d="M350 136 C392 136 398 108 444 108" stroke="var(--accent)" strokeWidth="2.2" />
          <path d="M350 136 C392 136 398 164 444 164" />
          <path d="M350 136 C392 136 398 220 444 220" />
        </g>

        <g transform="translate(20 44)">
          <rect width="128" height="64" rx="10" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="64" y="28" textAnchor="middle" fill="var(--ink)" fontSize="13" fontWeight="600">
            Spark Snapshots
          </text>
          <text x="64" y="47" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            Derived tables
          </text>
        </g>

        <g transform="translate(20 164)">
          <rect width="128" height="64" rx="10" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="64" y="28" textAnchor="middle" fill="var(--ink)" fontSize="13" fontWeight="600">
            Live Streams
          </text>
          <text x="64" y="47" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            Pricing &amp; signals
          </text>
        </g>

        <g transform="translate(206 94)">
          <rect width="144" height="84" rx="10" fill="var(--raised)" stroke="var(--accent)" strokeWidth="2" />
          <text x="72" y="34" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Kafka WAL
          </text>
          <text x="72" y="54" textAnchor="middle" fill="var(--accent)" fontSize="11.5">
            1,024 partitions
          </text>
          <text x="72" y="71" textAnchor="middle" fill="var(--muted)" fontSize="11">
            Helix shard map
          </text>
        </g>

        {[0, 1, 2, 3].map((idx) => {
          const y = 30 + idx * 56;
          const active = idx < 2;
          return (
            <g key={idx} transform={`translate(444 ${y})`}>
              <rect
                width="174"
                height="44"
                rx="9"
                fill="var(--raised)"
                stroke={active ? "var(--accent)" : "var(--line)"}
                strokeWidth={active ? "2" : "1.5"}
              />
              <text
                x="14"
                y="26"
                fill={active ? "var(--accent)" : "var(--ink)"}
                fontSize="13"
                fontWeight="600"
              >
                HRegion {idx}
              </text>
              <text
                x="160"
                y="26"
                textAnchor="end"
                fill={active ? "var(--accent)" : "var(--muted)"}
                fontSize="11.5"
              >
                {active ? "Serving reads" : "Replica"}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  if (slug === "stripe-idempotent-payment-apis") {
    return (
      <svg
        className="hl-svg"
        viewBox="0 0 640 272"
        role="img"
        aria-label="Stripe idempotent payment API topology: retried requests carrying an Idempotency-Key pass through an ACID key lock that replays stored responses or advances a single payment capture."
      >
        <defs>
          <pattern
            id="hl-grid-stripe"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="12" cy="12" r="1.1" fill="var(--line)" />
          </pattern>
        </defs>
        <rect width="640" height="272" rx="12" fill="url(#hl-grid-stripe)" />

        <g fill="none" stroke="var(--line)" strokeWidth="2">
          <path d="M150 136 H204" stroke="var(--accent)" strokeWidth="2.4" />
          <path d="M368 112 C400 112 406 72 440 72" stroke="var(--accent)" strokeWidth="2.4" />
          <path d="M368 160 C400 160 406 200 440 200" stroke="var(--danger)" strokeWidth="1.8" strokeDasharray="5 4" />
        </g>

        <g transform="translate(20 96)">
          <rect width="130" height="80" rx="10" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="65" y="32" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Client Retry
          </text>
          <text x="65" y="52" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            POST /charges
          </text>
          <text x="65" y="68" textAnchor="middle" fill="var(--accent)" fontSize="11">
            Idempotency-Key
          </text>
        </g>

        <g transform="translate(204 88)">
          <rect width="164" height="96" rx="10" fill="var(--raised)" stroke="var(--accent)" strokeWidth="2" />
          <text x="82" y="33" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            ACID Key Lock
          </text>
          <text x="82" y="53" textAnchor="middle" fill="var(--accent)" fontSize="11.5">
            Fingerprint + state
          </text>
          <text x="82" y="73" textAnchor="middle" fill="var(--muted)" fontSize="11">
            Atomic recovery point
          </text>
        </g>

        <g transform="translate(440 36)">
          <rect width="178" height="72" rx="10" fill="var(--raised)" stroke="var(--accent)" strokeWidth="2" />
          <text x="89" y="30" textAnchor="middle" fill="var(--accent)" fontSize="13.5" fontWeight="600">
            Single Capture
          </text>
          <text x="89" y="50" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            Commit once · store reply
          </text>
        </g>

        <g transform="translate(440 164)">
          <rect width="178" height="72" rx="10" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="89" y="30" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Deterministic Replay
          </text>
          <text x="89" y="50" textAnchor="middle" fill="var(--danger)" fontSize="11.5">
            409 on payload mismatch
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="hl-svg"
      viewBox="0 0 640 272"
      role="img"
      aria-label="Netflix EVCache topology: local applications read from zone-mirrored Memcached shards while Kafka asynchronously replicates mutations to remote AWS regions."
    >
      <defs>
        <pattern
          id="hl-grid-netflix"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="12" cy="12" r="1.1" fill="var(--line)" />
        </pattern>
      </defs>
      <rect width="640" height="272" rx="12" fill="url(#hl-grid-netflix)" />

      <g fill="none" stroke="var(--line)" strokeWidth="2">
        <path d="M138 110 C168 110 174 68 206 68" stroke="var(--accent)" strokeWidth="2.4" />
        <path d="M138 136 H206" stroke="var(--accent)" strokeWidth="2" />
        <path d="M138 162 C168 162 174 204 206 204" />
        <path d="M352 136 H414" stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 4" />
        <path d="M510 136 H546" stroke="var(--accent)" strokeWidth="2" />
      </g>

      <g transform="translate(20 98)">
        <rect width="118" height="76" rx="10" fill="var(--raised)" stroke="var(--accent)" strokeWidth="2" />
        <text x="59" y="33" textAnchor="middle" fill="var(--ink)" fontSize="13.5" fontWeight="600">
          EVCache Client
        </text>
        <text x="59" y="53" textAnchor="middle" fill="var(--accent)" fontSize="11.5">
          Zone-local reads
        </text>
      </g>

      {[
        { label: "AZ-a Shard", status: "Primary hit", active: true, y: 40 },
        { label: "AZ-b Mirror", status: "Fallback", active: true, y: 108 },
        { label: "AZ-c Mirror", status: "Mirrored write", active: false, y: 176 },
      ].map((zone) => (
        <g key={zone.label} transform={`translate(206 ${zone.y})`}>
          <rect
            width="146"
            height="56"
            rx="9"
            fill="var(--raised)"
            stroke={zone.active ? "var(--accent)" : "var(--line)"}
            strokeWidth={zone.active ? "2" : "1.5"}
          />
          <text
            x="73"
            y="25"
            textAnchor="middle"
            fill={zone.active ? "var(--accent)" : "var(--ink)"}
            fontSize="13"
            fontWeight="600"
          >
            {zone.label}
          </text>
          <text x="73" y="43" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
            {zone.status}
          </text>
        </g>
      ))}

      <g transform="translate(414 104)">
        <rect width="96" height="64" rx="10" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" />
        <text x="48" y="29" textAnchor="middle" fill="var(--ink)" fontSize="13" fontWeight="600">
          Kafka Relay
        </text>
        <text x="48" y="47" textAnchor="middle" fill="var(--muted)" fontSize="11">
          Async WAN
        </text>
      </g>

      <g transform="translate(546 96)">
        <rect width="76" height="80" rx="10" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" />
        <text x="38" y="34" textAnchor="middle" fill="var(--ink)" fontSize="12.5" fontWeight="600">
          Remote
        </text>
        <text x="38" y="52" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
          Region
        </text>
      </g>
    </svg>
  );
}

export function Home({
  dark = false,
  onLoadCase,
  onOpenPlaybook,
  onOpenSearch,
}: {
  dark?: boolean;
  onLoadCase?: (item: CaseStudy) => void;
  onOpenPlaybook?: (playbookId: string) => void;
  onOpenSearch?: () => void;
}) {
  const store = useStore();
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api<{ live: boolean; reason: string }>("/health"),
    staleTime: 15_000,
    retry: false,
  });

  // Section 1: Hero Workbench cases
  const heroCases = useMemo(() => {
    const resolved = HERO_SLUGS.map((slug) =>
      CASE_STUDIES.find((c) => c.slug === slug),
    ).filter((c): c is CaseStudy => Boolean(c));
    return resolved.length ? resolved : CASE_STUDIES.slice(0, 4);
  }, []);
  const [heroSlug, setHeroSlug] = useState<string>(heroCases[0]?.slug ?? "");
  const activeHeroCase =
    heroCases.find((c) => c.slug === heroSlug) ?? heroCases[0];

  // Section 2: Domains & Playbooks Explorer
  const domains = useMemo(() => {
    const seen = new Set<CaseDomain>();
    for (const pb of PLAYBOOKS) seen.add(pb.domain);
    return Array.from(seen);
  }, []);
  const [activeDomain, setActiveDomain] = useState<CaseDomain>(
    domains[0] ?? "Frontier AI & LLM Systems",
  );
  const [focusedPlaybookId, setFocusedPlaybookId] = useState<string | null>(
    null,
  );

  const casesByPlaybook = useMemo(() => {
    const map = new Map<string, CaseStudy[]>();
    for (const item of CASE_STUDIES) {
      const list = map.get(item.playbookId);
      if (list) list.push(item);
      else map.set(item.playbookId, [item]);
    }
    return map;
  }, []);

  const casesCountByDomain = useMemo(() => {
    const map = new Map<CaseDomain, number>();
    for (const item of CASE_STUDIES) {
      map.set(item.domain, (map.get(item.domain) ?? 0) + 1);
    }
    return map;
  }, []);

  const domainPlaybooks = useMemo(
    () => PLAYBOOKS.filter((pb) => pb.domain === activeDomain),
    [activeDomain],
  );

  const domainFeaturedCases = useMemo(() => {
    if (focusedPlaybookId) {
      return (casesByPlaybook.get(focusedPlaybookId) ?? []).slice(0, 4);
    }
    const picked: CaseStudy[] = [];
    for (const pb of domainPlaybooks) {
      const list = casesByPlaybook.get(pb.id) ?? [];
      for (const item of list.slice(0, 2)) {
        if (picked.length < 4) picked.push(item);
      }
    }
    if (picked.length < 4) {
      for (const item of CASE_STUDIES) {
        if (item.domain === activeDomain && !picked.includes(item)) {
          picked.push(item);
          if (picked.length === 4) break;
        }
      }
    }
    return picked;
  }, [activeDomain, domainPlaybooks, focusedPlaybookId, casesByPlaybook]);

  // Section 3: Global Engineering Teams index
  const teams = useMemo(() => {
    const grouped = new Map<
      string,
      { name: string; regions: Region[]; domains: CaseDomain[]; cases: CaseStudy[] }
    >();
    for (const item of CASE_STUDIES) {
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
    return Array.from(grouped.values()).sort((a, b) => {
      if (b.cases.length !== a.cases.length) return b.cases.length - a.cases.length;
      const pa = FEATURED_TEAM_PRIORITY.get(a.name) ?? 999;
      const pb = FEATURED_TEAM_PRIORITY.get(b.name) ?? 999;
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name);
    });
  }, []);

  const [selectedTeam, setSelectedTeam] = useState<string>(
    teams.find((t) => t.name === "Anthropic")?.name ?? teams[0]?.name ?? "",
  );
  const [showAllTeams, setShowAllTeams] = useState(false);

  const visibleTeams = useMemo(() => {
    if (showAllTeams) return teams;
    const base = teams.slice(0, 24);
    const extraNames = ["DeepSeek", "Notion", "Razorpay", "Nubank", "Grab", "ByteDance (TikTok)"];
    const inBase = new Set(base.map((t) => t.name));
    const extras = extraNames
      .map((name) => teams.find((t) => t.name === name))
      .filter((t): t is (typeof teams)[number] => Boolean(t && !inBase.has(t.name)));
    return [...base.slice(0, Math.max(0, 24 - extras.length)), ...extras];
  }, [teams, showAllTeams]);

  const activeTeam = teams.find((t) => t.name === selectedTeam) ?? teams[0];

  // Section 4: Walkthrough replay
  const [replay, setReplay] = useState(0);

  // Section 5: Live Local Database & Query Plan Inspector
  const postgresReady = Boolean(store.data?.postgres.ready);
  const sqliteReady = Boolean(store.data?.sqlite.ready);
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
  const [seedEngine, setSeedEngine] = useState<Backend>("sqlite");

  const maxCustomer = activeStore?.users ?? 1_000_000;
  const clampedCustomer = Math.min(Math.max(1, customerId), maxCustomer);
  const ownerShard = clampedCustomer % shards;

  const lookupQuery = useQuery({
    queryKey: ["home-lookup", activeEngine, clampedCustomer],
    queryFn: () =>
      api<CustomerRecord>(`/store/${activeEngine}/${clampedCustomer}`),
    enabled: Boolean(activeEngine),
    staleTime: 10_000,
    retry: false,
  });

  const customerPresets = [
    41,
    42,
    ...(maxCustomer >= 1_000_001 ? [1_000_001] : []),
  ];
  const verifiedSizes = new Set([
    ...(store.data?.sqlite.sizes ?? []),
    ...(store.data?.postgres.ready ? [store.data.postgres.users] : []),
  ]);
  const maxVerifiedUsers = Math.max(
    store.data?.postgres.ready ? store.data.postgres.users : 0,
    store.data?.sqlite.ready ? store.data.sqlite.users : 0,
  );

  // Section 6: Trade-off comparison
  const [compareShards, setCompareShards] = useState(4);

  // Section 7: 100-Lab Curriculum breakdown
  const curriculumModules = useMemo(() => {
    const groups = new Map<
      string,
      {
        name: string;
        count: number;
        minId: number;
        maxId: number;
        runnableLab?: CatalogueLab;
      }
    >();
    for (const lab of CATALOGUE) {
      const runnable = lab.id === 25 || lab.status !== "PLANNED";
      const existing = groups.get(lab.module);
      if (existing) {
        existing.count += 1;
        existing.minId = Math.min(existing.minId, lab.id);
        existing.maxId = Math.max(existing.maxId, lab.id);
        if (runnable && !existing.runnableLab) existing.runnableLab = lab;
      } else {
        groups.set(lab.module, {
          name: lab.module,
          count: 1,
          minId: lab.id,
          maxId: lab.id,
          runnableLab: runnable ? lab : undefined,
        });
      }
    }
    return Array.from(groups.values());
  }, []);

  const playbookById = useMemo(() => {
    const map = new Map<string, Playbook>();
    for (const pb of PLAYBOOKS) map.set(pb.id, pb);
    return map;
  }, []);

  function handleLoadCase(item: CaseStudy) {
    if (onLoadCase) {
      onLoadCase(item);
    } else {
      window.location.hash = "Playground";
    }
  }

  function handleOpenPlaybook(playbookId: string) {
    if (onOpenPlaybook) {
      onOpenPlaybook(playbookId);
    } else {
      window.location.hash = "Playbooks";
    }
  }

  function handleOpenSearch() {
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      window.location.hash = "Playbooks";
    }
  }

  function chooseCustomer(id: number) {
    setCustomerId(id);
    setDraftId(String(id));
  }

  const heroPreset = activeHeroCase ? formatPreset(activeHeroCase) : null;

  return (
    <div className="home-page">
      {/* Section 1: Hero Opening & Interactive Architecture Workbench */}
      <section className="hl-hero" aria-labelledby="home-title">
        <div className="hl-hero-head">
          <div className="hl-hero-copy">
            <h1 className="hl-hero-title" id="home-title">
              Learn system design from real production architectures.
            </h1>
            <p className="hl-hero-lead">
              Study {CASE_STUDIES.length} engineering case studies across{" "}
              {PLAYBOOKS.length} failure playbooks, break shards mid-run in an
              interactive playground, and inspect real multi-million-row SQLite
              or PostgreSQL query plans locally.
            </p>
          </div>
          <div className="hl-hero-actions">
            <a className="hl-btn hl-btn--primary" href="#Playground">
              <Play size={15} aria-hidden="true" />
              <span>Open Playground</span>
            </a>
            <a className="hl-btn hl-btn--secondary" href="#Playbooks">
              <span>Browse {CASE_STUDIES.length} Playbooks</span>
            </a>
            <button
              type="button"
              className="hl-btn hl-btn--search"
              onClick={handleOpenSearch}
            >
              <Search size={15} aria-hidden="true" />
              <span>Search everything</span>
              <kbd className="hl-kbd">⌘K</kbd>
            </button>
          </div>
        </div>

        {activeHeroCase && heroPreset && (
          <div className="hl-workbench" aria-label="Interactive architecture preview">
            <div className="hl-workbench-bar">
              <div
                className="hl-workbench-tabs"
                role="group"
                aria-label="Featured production architectures"
              >
                {heroCases.map((item) => {
                  const short = HERO_SHORT_LABELS[item.slug];
                  const selected = item.slug === activeHeroCase.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      className="hl-workbench-tab"
                      aria-pressed={selected}
                      onClick={() => setHeroSlug(item.slug)}
                    >
                      <span className="hl-tab-company">
                        {short?.company ?? item.company}
                      </span>
                      <span className="hl-tab-tag">
                        {short?.tag ?? item.domain}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="hl-workbench-preset mono">
                Preset · {heroPreset.shards} shards · {heroPreset.pattern} ·{" "}
                {heroPreset.rps} req/s
              </span>
            </div>

            <div className="hl-workbench-grid">
              <div className="hl-workbench-stage">
                <HeroTopologyDiagram slug={activeHeroCase.slug} />
              </div>

              <div className="hl-workbench-info">
                <div className="hl-chip-row">
                  <span className="hl-chip hl-chip--strong">
                    {activeHeroCase.company}
                  </span>
                  <span className="hl-chip">{activeHeroCase.domain}</span>
                  <span className="hl-chip hl-chip--mono">
                    {activeHeroCase.difficulty}
                  </span>
                </div>

                <h2 className="hl-workbench-title">{activeHeroCase.title}</h2>
                <p className="hl-workbench-summary">{activeHeroCase.summary}</p>

                <dl className="hl-preset-strip">
                  <div>
                    <dt>Shards</dt>
                    <dd>{heroPreset.shards}</dd>
                  </div>
                  <div>
                    <dt>Traffic pattern</dt>
                    <dd>{heroPreset.pattern}</dd>
                  </div>
                  <div>
                    <dt>Target rate</dt>
                    <dd>{heroPreset.rps} req/s</dd>
                  </div>
                  <div>
                    <dt>Cache tier</dt>
                    <dd>{heroPreset.cache ? "Enabled" : "Off"}</dd>
                  </div>
                </dl>

                <div className="hl-failure-box">
                  <span className="hl-failure-label">Failure mode to test</span>
                  <p>{activeHeroCase.failureMode}</p>
                </div>

                <div className="hl-workbench-actions">
                  <button
                    type="button"
                    className="hl-btn hl-btn--accent"
                    onClick={() => handleLoadCase(activeHeroCase)}
                  >
                    <Play size={15} aria-hidden="true" />
                    <span>Load in Playground</span>
                  </button>
                  <a
                    className="hl-source-link"
                    href={activeHeroCase.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Read blog</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="hl-flow">
        {/* Section 2: Interactive Failure Playbooks Explorer */}
        <section className="hl-section" aria-labelledby="hl-playbooks-title">
          <div className="hl-section-head">
            <div>
              <h2 className="hl-heading" id="hl-playbooks-title">
                {PLAYBOOKS.length} failure playbooks across {domains.length}{" "}
                engineering domains
              </h2>
              <p className="hl-context">
                Each playbook groups real engineering trade-offs around a single
                production bottleneck, linking directly to runnable Playground
                presets and original source write-ups.
              </p>
            </div>
            <a className="hl-text-link" href="#Playbooks">
              Open full library
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>

          <div
            className="hl-domain-tabs"
            role="group"
            aria-label="Filter playbooks by domain"
          >
            {domains.map((domain) => {
              const count = casesCountByDomain.get(domain) ?? 0;
              return (
                <button
                  key={domain}
                  type="button"
                  className="hl-domain-tab"
                  aria-pressed={activeDomain === domain}
                  onClick={() => {
                    setActiveDomain(domain);
                    setFocusedPlaybookId(null);
                  }}
                >
                  <span>{domain}</span>
                  <span className="hl-count-badge">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="hl-explorer-grid">
            <div className="hl-playbook-col">
              <div className="hl-col-head">
                <h3 className="hl-subhead">
                  Playbooks in {activeDomain}
                </h3>
                {focusedPlaybookId && (
                  <button
                    type="button"
                    className="hl-inline-btn"
                    onClick={() => setFocusedPlaybookId(null)}
                  >
                    Show all in domain
                  </button>
                )}
              </div>

              <div className="hl-playbook-list">
                {domainPlaybooks.map((pb) => {
                  const count = casesByPlaybook.get(pb.id)?.length ?? 0;
                  const focused = focusedPlaybookId === pb.id;
                  return (
                    <article
                      key={pb.id}
                      className="hl-playbook-card"
                      data-focused={focused}
                    >
                      <div className="hl-playbook-meta">
                        <span className="mono">Playbook {pb.number}</span>
                        <span className="mono">
                          {count}{" "}
                          {count === 1 ? "perspective" : "perspectives"}
                        </span>
                      </div>
                      <h4 className="hl-playbook-title">{pb.title}</h4>
                      <p className="hl-playbook-problem">{pb.problem}</p>
                      <div className="hl-playbook-foot">
                        <button
                          type="button"
                          className="hl-inline-btn"
                          aria-pressed={focused}
                          onClick={() =>
                            setFocusedPlaybookId(focused ? null : pb.id)
                          }
                        >
                          {focused ? "Showing cases" : "Filter cases"}
                        </button>
                        <button
                          type="button"
                          className="hl-inline-link"
                          onClick={() => handleOpenPlaybook(pb.id)}
                        >
                          <span>Open playbook</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="hl-cases-col">
              <div className="hl-col-head">
                <h3 className="hl-subhead">
                  {focusedPlaybookId
                    ? `Case studies · ${playbookById.get(focusedPlaybookId)?.title ?? activeDomain}`
                    : `Featured case studies · ${activeDomain}`}
                </h3>
                <span className="mono">
                  Showing {domainFeaturedCases.length} of{" "}
                  {focusedPlaybookId
                    ? (casesByPlaybook.get(focusedPlaybookId)?.length ?? 0)
                    : (casesCountByDomain.get(activeDomain) ?? 0)}
                </span>
              </div>

              <div className="hl-case-grid">
                {domainFeaturedCases.map((item) => {
                  const preset = formatPreset(item);
                  return (
                    <article key={item.id} className="hl-case-card">
                      <div className="hl-chip-row">
                        <span className="hl-chip hl-chip--strong">
                          {item.company}
                        </span>
                        <span className="hl-chip">{item.region}</span>
                        <span className="hl-chip hl-chip--mono">
                          {item.difficulty}
                        </span>
                      </div>
                      <h4 className="hl-case-title">{item.title}</h4>
                      <div className="hl-pick-box">
                        <span className="hl-pick-label">Pick this when</span>
                        <p>{item.pickWhen}</p>
                      </div>
                      <div className="hl-case-foot">
                        <div className="hl-case-actions">
                          <button
                            type="button"
                            className="hl-btn hl-btn--small"
                            onClick={() => handleLoadCase(item)}
                          >
                            <Play size={13} aria-hidden="true" />
                            <span>Load in Playground</span>
                          </button>
                          <a
                            className="hl-source-link"
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>Read blog</span>
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        </div>
                        <span className="hl-preset-tag mono">
                          {preset.shards}s · {preset.pattern} · {preset.rps} rps
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Global Engineering Teams Directory Preview */}
        <section className="hl-section" aria-labelledby="hl-teams-title">
          <div className="hl-section-head">
            <div>
              <h2 className="hl-heading" id="hl-teams-title">
                Architecture notes from {teams.length} global engineering teams
              </h2>
              <p className="hl-context">
                Select any team to inspect its documented production case
                studies, open original engineering write-ups, or load a preset
                straight into the Playground.
              </p>
            </div>
            <button
              type="button"
              className="hl-inline-btn"
              onClick={() => setShowAllTeams((prev) => !prev)}
            >
              {showAllTeams
                ? "Show top 24 teams"
                : `Show all ${teams.length} teams`}
            </button>
          </div>

          <div
            className="hl-team-index"
            role="group"
            aria-label="Global engineering teams"
          >
            {visibleTeams.map((team) => {
              const active = activeTeam?.name === team.name;
              return (
                <button
                  key={team.name}
                  type="button"
                  className="hl-team-pill"
                  aria-pressed={active}
                  onClick={() => setSelectedTeam(team.name)}
                >
                  <span className="hl-team-name">{team.name}</span>
                  <span className="hl-team-count mono">
                    {team.cases.length}
                  </span>
                </button>
              );
            })}
          </div>

          {activeTeam && (
            <div className="hl-team-drawer" aria-live="polite">
              <div className="hl-team-drawer-head">
                <div>
                  <div className="hl-chip-row">
                    <span className="hl-chip hl-chip--strong">
                      {activeTeam.cases.length}{" "}
                      {activeTeam.cases.length === 1
                        ? "case study"
                        : "case studies"}
                    </span>
                    {activeTeam.regions.map((region) => (
                      <span key={region} className="hl-chip">
                        {region}
                      </span>
                    ))}
                  </div>
                  <h3 className="hl-drawer-title">{activeTeam.name}</h3>
                  <p className="hl-drawer-sub">
                    Covering {activeTeam.domains.join(" · ")}
                  </p>
                </div>
                <a className="hl-text-link" href="#Playbooks">
                  Browse all teams in Playbooks
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>

              <div className="hl-team-cases">
                {activeTeam.cases.map((item) => {
                  const pb = playbookById.get(item.playbookId);
                  return (
                    <article key={item.id} className="hl-team-case">
                      <div className="hl-team-case-top">
                        <span className="mono">{item.domain}</span>
                        {pb && (
                          <button
                            type="button"
                            className="hl-inline-link"
                            onClick={() => handleOpenPlaybook(pb.id)}
                          >
                            Playbook {pb.number}
                          </button>
                        )}
                      </div>
                      <h4 className="hl-case-title">{item.title}</h4>
                      <p className="hl-team-case-copy">{item.summary}</p>
                      <div className="hl-case-actions">
                        <button
                          type="button"
                          className="hl-btn hl-btn--small"
                          onClick={() => handleLoadCase(item)}
                        >
                          <Play size={13} aria-hidden="true" />
                          <span>Load in Playground</span>
                        </button>
                        <a
                          className="hl-source-link"
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>Read blog</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Section 4: Interactive Failure & Outage Walkthrough */}
        <section
          className="hl-section hl-walkthrough-section"
          aria-labelledby="hl-outage-title"
        >
          <div className="hl-walkthrough-copy">
            <h2 className="hl-heading" id="hl-outage-title">
              Trace a route, stop a shard, watch recovery
            </h2>
            <p className="hl-context">
              Sharding limits the blast radius of a database outage to the
              customers mapped to that shard. In the Playground, you can trace a
              customer&rsquo;s exact route, take a shard offline mid-experiment,
              and observe partial availability and automatic recovery in the run
              log.
            </p>
            <div className="hl-exception-pair">
              <div className="hl-exception-row" data-state="down">
                <strong>Customer 41 · Shard 1 offline</strong>
                <p>Order lookup fails until shard 1 recovers.</p>
              </div>
              <div className="hl-exception-row">
                <strong>Customer 42 · Shard 2 online</strong>
                <p>Checkout and order history keep serving normally.</p>
              </div>
            </div>
            <div className="hl-walkthrough-cta">
              <a className="hl-btn hl-btn--secondary" href="#Playground">
                <Play size={15} aria-hidden="true" />
                <span>Try fault injection in Playground</span>
              </a>
            </div>
          </div>

          <figure className="hl-walkthrough-stage">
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

        {/* Section 5: Verified Local Database & Live Query Plan Inspector */}
        <section className="hl-section" aria-labelledby="hl-db-title">
          <div className="hl-section-head">
            <div>
              <h2 className="hl-heading" id="hl-db-title">
                {activeStore && activeEngine
                  ? `${fmt(activeStore.users)} customers and ${fmt(activeStore.orders)} orders verified locally`
                  : "Verify real multi-million-row queries on your machine"}
              </h2>
              <p className="hl-context">
                {activeStore && activeEngine
                  ? `Verified in ${ENGINE_NAMES[activeEngine]} with ${fmt(activeStore.products)} products on ${new Date(activeStore.verifiedAt!).toLocaleString()}. Every lookup below runs against these real local rows. Experiment runs provision separate temporary databases so faults cannot touch your store.`
                  : "SystemLab ships with local SQLite and Docker PostgreSQL seed scripts. Seed 1M customers, grow up to 10M without overwriting existing orders, and inspect real execution times and query plans here."}
              </p>
            </div>
            <a className="hl-text-link" href="#Database">
              Open local database explorer
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>

          <div className="hl-db-panel">
            <div className="hl-panel-head">
              <h3 className="hl-panel-title">
                Customer {fmt(clampedCustomer)} routes to shard {ownerShard}
              </h3>
              <span className="mono">
                {fmt(clampedCustomer)} % {shards} = {ownerShard}
              </span>
            </div>

            <div className="hl-shards" aria-label="Shard assignment">
              {Array.from({ length: shards }, (_, i) => (
                <div
                  key={i}
                  className="hl-shard"
                  data-active={i === ownerShard}
                >
                  <span className="hl-shard-name">
                    <Database size={15} aria-hidden="true" /> Shard {i}
                  </span>
                  <span className="mono">
                    {i === ownerShard ? "Selected" : "Idle"}
                  </span>
                </div>
              ))}
            </div>

            <div className="hl-controls">
              <div className="hl-control-group">
                <span>Try a customer ID</span>
                <div className="hl-btn-row">
                  {customerPresets.map((id) => (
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
                className="hl-custom-form"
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

              <div className="hl-control-group">
                <span>Shard count</span>
                <div className="hl-btn-row">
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
                <div className="hl-control-group">
                  <span>Local engine</span>
                  <div className="hl-btn-row">
                    {(["postgres", "sqlite"] as const).map((engine) => (
                      <button
                        key={engine}
                        type="button"
                        aria-pressed={activeEngine === engine}
                        onClick={() => setSelectedEngine(engine)}
                      >
                        {ENGINE_NAMES[engine]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hl-lookup-result" aria-live="polite">
              {!activeEngine ? (
                <p className="hl-lookup-note">
                  No local database is verified yet. Run one of the seed
                  commands below to query real orders and inspect{" "}
                  <code>EXPLAIN QUERY PLAN</code> for customer{" "}
                  {fmt(clampedCustomer)}.
                </p>
              ) : lookupQuery.isPending ? (
                <p className="hl-lookup-note">
                  Querying customer {fmt(clampedCustomer)} in{" "}
                  {ENGINE_NAMES[activeEngine]}…
                </p>
              ) : lookupQuery.error ? (
                <p className="hl-lookup-note" role="alert">
                  {(lookupQuery.error as Error).message}{" "}
                  <button type="button" onClick={() => lookupQuery.refetch()}>
                    Retry lookup
                  </button>
                </p>
              ) : lookupQuery.data ? (
                <>
                  <div className="hl-lookup-meta">
                    <strong>
                      {lookupQuery.data.name} ·{" "}
                      {lookupQuery.data.elapsedMs.toFixed(3)} ms in{" "}
                      {ENGINE_NAMES[activeEngine]}
                    </strong>
                    <span className="mono">
                      1 measured query across {fmt(lookupQuery.data.users)}{" "}
                      customers
                    </span>
                  </div>
                  <div className="hl-table-scroll">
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
                  </div>
                  <details>
                    <summary>Inspect EXPLAIN QUERY PLAN</summary>
                    <pre data-lenis-prevent="">{lookupQuery.data.plan}</pre>
                  </details>
                </>
              ) : null}
            </div>
          </div>

          <div className="hl-evidence-grid">
            <div className="hl-table-wrap">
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
                  {MILESTONES.map((m) => {
                    const reached =
                      verifiedSizes.has(m.users) ||
                      maxVerifiedUsers >= m.users;
                    return (
                      <tr key={m.label}>
                        <td>{m.label}</td>
                        <td>{fmt(m.users)}</td>
                        <td>10,000</td>
                        <td>{fmt(m.users * 2)}</td>
                        <td className={reached ? "hl-verified" : undefined}>
                          {reached ? "Verified locally" : "Ready to seed"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="hl-seed-box">
              <div className="spread">
                <div className="hl-btn-row">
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
                  ? "Run from the repository root in a second terminal. Each milestone keeps existing customers and orders intact."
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
            </div>
          </div>
        </section>

        {/* Section 6: Point Lookup vs. Scatter-Gather Trade-off */}
        <section className="hl-section" aria-labelledby="hl-tradeoff-title">
          <div className="hl-section-head">
            <div>
              <h2 className="hl-heading" id="hl-tradeoff-title">
                Same shards, two different query costs
              </h2>
              <p className="hl-context">
                Horizontal sharding accelerates targeted reads that carry the
                shard key, while turning cross-shard aggregations into
                scatter-gather fan-out unless you cache or pre-aggregate them.
              </p>
            </div>
            <div
              className="hl-btn-row"
              role="group"
              aria-label="Cluster size comparison"
            >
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

          <div className="hl-compare-grid">
            <article className="hl-compare-card">
              <div>
                <h3 className="hl-card-heading">Point lookup</h3>
                <p>
                  The router hashes customer 41 directly to shard{" "}
                  {41 % compareShards} and sends one query.
                </p>
              </div>
              <code>SELECT * FROM orders WHERE customer_id = 41</code>
              <div className="hl-compare-stat">1 of {compareShards} shards</div>
              <div className="hl-bars" aria-hidden="true">
                {Array.from({ length: compareShards }, (_, i) => (
                  <div
                    key={i}
                    className="hl-bar"
                    data-lit={i === 41 % compareShards ? "true" : "false"}
                  />
                ))}
              </div>
              <p>
                Adding shards shrinks each table and B-tree index, spreading
                single-customer reads and writes across more servers.
              </p>
            </article>

            <article className="hl-compare-card">
              <div>
                <h3 className="hl-card-heading">Scatter-gather aggregation</h3>
                <p>
                  No single shard holds every customer, so the API fans out to
                  every database and waits for all replies.
                </p>
              </div>
              <code>SELECT count(*) FROM orders</code>
              <div className="hl-compare-stat">
                {compareShards} of {compareShards} shards
              </div>
              <div className="hl-bars" aria-hidden="true">
                {Array.from({ length: compareShards }, (_, i) => (
                  <div key={i} className="hl-bar" data-lit="warn" />
                ))}
              </div>
              <p>
                Tail latency tracks the slowest shard, and one unavailable shard
                blocks an exact total unless served from a cache or materialized
                counter.
              </p>
            </article>
          </div>
        </section>

        {/* Section 7: 100-Lab Curriculum & Instant ⌘K Discovery */}
        <section className="hl-section" aria-labelledby="hl-curriculum-title">
          <div className="hl-section-head">
            <div>
              <h2 className="hl-heading" id="hl-curriculum-title">
                {CATALOGUE.length}-lab curriculum &amp; instant{" "}
                <kbd className="hl-kbd hl-kbd--inline">⌘K</kbd> discovery
              </h2>
              <p className="hl-context">
                Structured across {curriculumModules.length} progressive
                engineering modules from fundamentals to distributed financial
                and marketplace architectures. Start with Lab 25 today; the
                remaining {CATALOGUE.length - 1} labs include full lesson briefs
                and failure scenarios in the catalogue.
              </p>
            </div>
            <a className="hl-text-link" href="#Catalogue">
              Browse all {CATALOGUE.length} labs
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>

          <div className="hl-search-teaser">
            <button
              type="button"
              className="hl-search-launcher"
              onClick={handleOpenSearch}
            >
              <span className="hl-search-launcher-left">
                <Search size={17} aria-hidden="true" />
                <span>
                  Jump to any of {PLAYBOOKS.length} playbooks,{" "}
                  {CASE_STUDIES.length} case studies, or {CATALOGUE.length} labs…
                </span>
              </span>
              <kbd className="hl-kbd">⌘K</kbd>
            </button>
            <div className="hl-search-examples">
              <span className="mono">Try searching:</span>
              {SEARCH_EXAMPLES.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="hl-example-chip"
                  onClick={handleOpenSearch}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div className="hl-module-grid">
            {curriculumModules.map((mod) => {
              const hasRunnable = Boolean(mod.runnableLab);
              return (
                <article
                  key={mod.name}
                  className="hl-module-card"
                  data-runnable={hasRunnable}
                >
                  <div className="hl-module-top">
                    <span className="mono">
                      Labs {mod.minId}–{mod.maxId}
                    </span>
                    <span
                      className={
                        hasRunnable
                          ? "hl-module-badge hl-module-badge--live"
                          : "hl-module-badge"
                      }
                    >
                      {hasRunnable ? "Lab 25 runnable" : `${mod.count} briefs`}
                    </span>
                  </div>
                  <h3 className="hl-module-title">{mod.name}</h3>
                  {mod.runnableLab ? (
                    <div className="hl-module-foot">
                      <span className="hl-module-note">
                        Lab {mod.runnableLab.id}: {mod.runnableLab.title}
                      </span>
                      <a className="hl-module-launch" href="#Playground">
                        Open sharding lab
                      </a>
                    </div>
                  ) : (
                    <div className="hl-module-foot">
                      <span className="hl-module-note">
                        {mod.count} structured labs
                      </span>
                      <a className="hl-inline-link" href="#Catalogue">
                        Read briefs
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Section 8: Execution Modes & Closing Action */}
      <section className="hl-modes-band" aria-labelledby="hl-modes-title">
        <div className="hl-modes-inner">
          <div className="hl-modes-head">
            <h2 className="hl-heading" id="hl-modes-title">
              Simulated estimates and measured runs stay strictly separate
            </h2>
            <p className="hl-context">
              Every experiment in SystemLab is labeled with how it was produced.
              You can never compare a simulated estimate against a measured
              database run as if they came from the same system.
            </p>
          </div>

          <div className="hl-modes-grid">
            <article className="hl-mode-card">
              <div className="hl-mode-head">
                <h3 className="hl-card-heading">Simulation mode</h3>
                <span className="hl-status-pill hl-status-pill--ready">
                  Ready now · Simulated
                </span>
              </div>
              <p>
                Runs immediately in this browser and API server with no Docker
                dependency. Uses a deterministic workload seed to model shard
                skew, cache behavior, latency curves, and partial outage impact.
              </p>
              <ul className="hl-mode-list">
                <li>Instant start for all {CASE_STUDIES.length} playbook presets</li>
                <li>Deterministic seed for controlled A/B changes</li>
                <li>Explicitly labeled as simulated output on every chart</li>
              </ul>
            </article>

            <article className="hl-mode-card">
              <div className="hl-mode-head">
                <h3 className="hl-card-heading">Local Live Infrastructure</h3>
                <span
                  className={
                    health.data?.live
                      ? "hl-status-pill hl-status-pill--ready"
                      : "hl-status-pill"
                  }
                >
                  {health.isPending
                    ? "Checking host…"
                    : health.data?.live
                      ? "Live runner reachable · Measured"
                      : "Simulation active on this host"}
                </span>
              </div>
              <p>
                Provisions isolated local PostgreSQL 17 shards, optional Redis
                cache, and k6 load generation on Docker hosts, recording real
                response times, query plans, and recovery behavior before
                automatic cleanup.
              </p>
              <p className="hl-health-note mono" role="status">
                {health.isPending
                  ? "Querying /v1/health for local live runner status…"
                  : health.data?.live
                    ? "Local Docker live runner is reachable on this host."
                    : health.data?.reason ||
                      "Local Docker live runner unavailable. Simulation mode remains ready."}
              </p>
            </article>
          </div>

          <div className="hl-closing">
            <div>
              <h2 className="hl-closing-title">
                Test one architectural change at a time
              </h2>
              <p className="hl-closing-copy">
                Start from a real production playbook preset or a single-node
                baseline, change one variable, and inspect latency, failed
                requests, and order correctness side by side.
              </p>
            </div>
            <div className="hl-closing-actions">
              <a className="hl-btn hl-btn--primary" href="#Playground">
                <Play size={15} aria-hidden="true" />
                <span>Open Playground</span>
              </a>
              <a className="hl-btn hl-btn--secondary" href="#Playbooks">
                <span>Browse Playbooks</span>
              </a>
              <a className="hl-text-link" href="#Database">
                Local Database
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
