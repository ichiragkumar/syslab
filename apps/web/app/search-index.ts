import catalogue from "../../../packages/contracts/catalogue.json" with { type: "json" };
import {
  CASE_STUDIES,
  PLAYBOOKS,
  type CaseStudy,
  type Playbook,
} from "../../../packages/contracts/playbooks/index";

export type SearchCategory = "all" | "case" | "playbook" | "lab" | "action";
export type SearchItemKind = Exclude<SearchCategory, "all">;

export type ActionId =
  | "nav-home"
  | "nav-playbooks"
  | "nav-playground"
  | "nav-catalogue"
  | "nav-database"
  | "nav-history"
  | "toggle-theme"
  | "reset-lab-25";

interface CatalogueEntry {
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
}

export interface SearchItem {
  id: string;
  kind: SearchItemKind;
  title: string;
  subtitle: string;
  badge?: string;
  primaryIds: string[];
  company?: string;
  domain?: string;
  region?: string;
  difficulty?: string;
  secondaryText: string;
  deepText: string;
  href?: string;
  actionId?: ActionId;
  playbookId?: string;
  playbookNumber?: string;
  caseCount?: number;
  caseStudy?: CaseStudy;
  sourceUrl?: string;
  blogTitle?: string;
  labId?: number;
  runnable?: boolean;
  /** Pre-lowercased fields for fast scoring */
  _title: string;
  _company: string;
  _domain: string;
  _region: string;
  _secondary: string;
  _deep: string;
  _full: string;
}

const FEATURED_CASE_SLUGS = [
  "anthropic-prompt-caching-prefix-reuse",
  "airbnb-mussel-derived-kv-store",
  "openai-scaling-postgresql-chatgpt-state-tier",
  "deepseek-v3-mla-moe-dualpipe",
  "stripe-idempotent-payment-apis",
] as const;

const FEATURED_PLAYBOOK_IDS = [
  "frontier-inference-caching",
  "postgres-horizontal-sharding",
  "idempotent-payments",
] as const;

const FEATURED_ACTION_IDS: ActionId[] = [
  "nav-playbooks",
  "nav-playground",
  "nav-catalogue",
  "nav-database",
  "nav-history",
  "toggle-theme",
  "reset-lab-25",
  "nav-home",
];

const KIND_ORDER: Record<SearchItemKind, number> = {
  case: 0,
  playbook: 1,
  lab: 2,
  action: 3,
};

export function tokenize(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWordPrefix(text: string, token: string): boolean {
  if (!token) return false;
  const idx = text.indexOf(token);
  if (idx === -1) return false;
  if (idx === 0) return true;
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(token)}`);
  return re.test(text);
}

function makeItem(
  base: Omit<
    SearchItem,
    "_title" | "_company" | "_domain" | "_region" | "_secondary" | "_deep" | "_full"
  >,
): SearchItem {
  const _title = base.title.toLowerCase();
  const _company = (base.company ?? "").toLowerCase();
  const _domain = (base.domain ?? "").toLowerCase();
  const _region = (base.region ?? "").toLowerCase();
  const _secondary = base.secondaryText.toLowerCase();
  const _deep = base.deepText.toLowerCase();
  const _full = [
    base.primaryIds.join(" "),
    _title,
    _company,
    _domain,
    _region,
    (base.difficulty ?? "").toLowerCase(),
    _secondary,
    _deep,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    ...base,
    _title,
    _company,
    _domain,
    _region,
    _secondary,
    _deep,
    _full,
  };
}

function buildActionItems(): SearchItem[] {
  const defs: Array<{
    actionId: ActionId;
    title: string;
    subtitle: string;
    href?: string;
    badge?: string;
    keywords: string[];
  }> = [
    {
      actionId: "nav-home",
      title: "Home",
      subtitle: "SystemLab overview, live shard router & local dataset",
      href: "#",
      badge: "Page",
      keywords: ["home", "landing", "overview", "start", "dashboard"],
    },
    {
      actionId: "nav-playbooks",
      title: "Playbooks",
      subtitle: "20 failure playbooks & 100 real-world case studies",
      href: "#Playbooks",
      badge: "Page",
      keywords: ["playbooks", "case studies", "companies", "patterns", "blogs"],
    },
    {
      actionId: "nav-playground",
      title: "Playground",
      subtitle: "Interactive experiments, topology & fault injection",
      href: "#Playground",
      badge: "Page",
      keywords: ["playground", "experiment", "simulation", "live", "run", "fault"],
    },
    {
      actionId: "nav-catalogue",
      title: "Catalogue",
      subtitle: "100 structured system design labs & curriculum",
      href: "#Catalogue",
      badge: "Page",
      keywords: ["catalogue", "catalog", "labs", "curriculum", "syllabus"],
    },
    {
      actionId: "nav-database",
      title: "Local database",
      subtitle: "Verified SQLite / PostgreSQL query inspector",
      href: "#Database",
      badge: "Page",
      keywords: ["database", "sqlite", "postgres", "postgresql", "sql", "seed", "query plan"],
    },
    {
      actionId: "nav-history",
      title: "Experiment history",
      subtitle: "Compare saved runs side by side",
      href: "#History",
      badge: "Page",
      keywords: ["history", "runs", "compare", "saved", "diff", "benchmarks"],
    },
    {
      actionId: "toggle-theme",
      title: "Toggle light / dark theme",
      subtitle: "Switch color appearance between light and dark mode",
      badge: "Action",
      keywords: ["theme", "dark", "light", "mode", "appearance", "color"],
    },
    {
      actionId: "reset-lab-25",
      title: "Reset Playground to Lab 25",
      subtitle: "Clear active case preset and restore default sharding lab",
      href: "#Playground",
      badge: "Action",
      keywords: ["reset", "default", "lab 25", "sharding", "clear case", "playground"],
    },
  ];

  return defs.map((def) =>
    makeItem({
      id: `action:${def.actionId}`,
      kind: "action",
      title: def.title,
      subtitle: def.subtitle,
      badge: def.badge,
      href: def.href,
      actionId: def.actionId,
      primaryIds: [def.actionId, def.title.toLowerCase()],
      secondaryText: [def.subtitle, ...def.keywords].join(" "),
      deepText: "",
    }),
  );
}

function buildPlaybookItems(
  playbooks: Playbook[],
  cases: CaseStudy[],
): SearchItem[] {
  const casesByPlaybook = new Map<string, CaseStudy[]>();
  for (const item of cases) {
    const list = casesByPlaybook.get(item.playbookId);
    if (list) list.push(item);
    else casesByPlaybook.set(item.playbookId, [item]);
  }

  return playbooks.map((pb) => {
    const pbCases = casesByPlaybook.get(pb.id) ?? [];
    const companies = Array.from(new Set(pbCases.map((c) => c.company)));
    const numPlain = String(Number(pb.number));
    const slugWords = pb.id.replace(/-/g, " ");

    return makeItem({
      id: `playbook:${pb.id}`,
      kind: "playbook",
      title: pb.title,
      subtitle: `Playbook ${pb.number} · ${pbCases.length} ${pbCases.length === 1 ? "perspective" : "perspectives"} · ${pb.domain}`,
      badge: `PB ${pb.number}`,
      playbookId: pb.id,
      playbookNumber: pb.number,
      caseCount: pbCases.length,
      domain: pb.domain,
      href: "#Playbooks",
      primaryIds: [
        pb.number.toLowerCase(),
        `#${pb.number.toLowerCase()}`,
        numPlain,
        `#${numPlain}`,
        `playbook ${pb.number.toLowerCase()}`,
        `playbook ${numPlain}`,
        `pb ${pb.number.toLowerCase()}`,
        pb.id.toLowerCase(),
      ],
      secondaryText: [
        pb.problem,
        slugWords,
        companies.join(" "),
      ].join(" "),
      deepText: pbCases
        .map((c) => `${c.title} ${c.architectureConcept} ${c.failureMode}`)
        .join(" "),
    });
  });
}

function buildCaseItems(cases: CaseStudy[]): SearchItem[] {
  return cases.map((item) => {
    const padded = String(item.id).padStart(2, "0");
    const plain = String(item.id);
    const slugWords = item.slug.replace(/-/g, " ");

    return makeItem({
      id: `case:${item.slug}`,
      kind: "case",
      title: item.title,
      subtitle: `${item.company} · ${item.region} · ${item.domain}`,
      badge: `#${padded}`,
      company: item.company,
      domain: item.domain,
      region: item.region,
      difficulty: item.difficulty,
      playbookId: item.playbookId,
      caseStudy: item,
      sourceUrl: item.sourceUrl,
      blogTitle: item.blogTitle,
      href: "#Playground",
      primaryIds: [
        `#${plain}`,
        `#${padded}`,
        plain,
        padded,
        `case ${plain}`,
        `case ${padded}`,
        item.slug.toLowerCase(),
      ],
      secondaryText: [
        item.summary,
        item.blogTitle,
        slugWords,
        item.playbookId.replace(/-/g, " "),
      ].join(" "),
      deepText: [
        item.pickWhen,
        item.architectureConcept,
        item.tradeoff,
        item.failureMode,
        item.metricsToWatch.join(" "),
      ].join(" "),
    });
  });
}

function buildLabItems(labs: CatalogueEntry[]): SearchItem[] {
  return labs.map((lab) => {
    const runnable = lab.id === 25;
    const padded = String(lab.id).padStart(2, "0");
    const plain = String(lab.id);

    return makeItem({
      id: `lab:${lab.id}`,
      kind: "lab",
      title: `Lab ${lab.id}: ${lab.title}`,
      subtitle: `${lab.module} · ${lab.difficulty}${runnable ? " · Interactive" : " · Lesson plan"}`,
      badge: runnable ? "Runnable" : `Lab ${lab.id}`,
      domain: lab.module,
      difficulty: lab.difficulty,
      labId: lab.id,
      runnable,
      href: runnable ? "#Playground" : "#Catalogue",
      primaryIds: [
        `lab ${plain}`,
        `lab ${padded}`,
        `#${plain}`,
        `#${padded}`,
        plain,
        padded,
      ],
      secondaryText: [
        lab.title,
        lab.module,
        lab.difficulty,
        lab.objective,
        lab.status,
        runnable ? "try now runnable interactive playground" : "planned catalogue",
      ].join(" "),
      deepText: [lab.exercise, lab.failure, lab.evidence].join(" "),
    });
  });
}

export function buildSearchIndex(): SearchItem[] {
  const labs = catalogue as CatalogueEntry[];
  return [
    ...buildActionItems(),
    ...buildPlaybookItems(PLAYBOOKS, CASE_STUDIES),
    ...buildCaseItems(CASE_STUDIES),
    ...buildLabItems(labs),
  ];
}

function matchesAllTokens(item: SearchItem, tokens: string[]): boolean {
  for (const token of tokens) {
    if (!item._full.includes(token)) return false;
  }
  return true;
}

function scoreItem(
  item: SearchItem,
  tokens: string[],
  queryNorm: string,
): number {
  let score = 0;

  // Full query phrase matches
  if (queryNorm.length >= 2) {
    if (item.primaryIds.includes(queryNorm)) {
      score += 180;
    } else if (item._company === queryNorm || item._title === queryNorm) {
      score += 165;
    } else if (
      item._company.startsWith(queryNorm) ||
      item._title.startsWith(queryNorm)
    ) {
      score += 110;
    } else if (item._title.includes(queryNorm)) {
      score += 65;
    } else if (item._secondary.includes(queryNorm)) {
      score += 30;
    } else if (item._deep.includes(queryNorm)) {
      score += 18;
    }
  }

  for (const token of tokens) {
    if (item.primaryIds.includes(token)) {
      score += 140;
    } else if (item._company === token || item._title === token) {
      score += 130;
    } else if (
      item._company.startsWith(token) ||
      item._title.startsWith(token)
    ) {
      score += 100;
    } else if (hasWordPrefix(item._title, token)) {
      score += 85;
    } else if (item._company.includes(token)) {
      score += 78;
    } else if (item._title.includes(token)) {
      score += 65;
    } else if (
      item._domain.includes(token) ||
      item._region.includes(token)
    ) {
      score += 45;
    } else if (hasWordPrefix(item._secondary, token)) {
      score += 34;
    } else if (item._secondary.includes(token)) {
      score += 26;
    } else if (hasWordPrefix(item._deep, token)) {
      score += 20;
    } else if (item._deep.includes(token)) {
      score += 14;
    }
  }

  if (item.runnable) {
    score += 14;
  }

  return score;
}

function getCuratedDefaults(
  index: SearchItem[],
  category: SearchCategory,
  limit: number,
): SearchItem[] {
  const byId = new Map(index.map((item) => [item.id, item]));

  if (category === "all") {
    const featured: SearchItem[] = [];
    const seen = new Set<string>();
    const pushIfFound = (id: string) => {
      const item = byId.get(id);
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        featured.push(item);
      }
    };

    // Iconic case studies
    for (const slug of FEATURED_CASE_SLUGS) pushIfFound(`case:${slug}`);
    // Runnable Lab 25
    pushIfFound("lab:25");
    // Top featured playbooks
    for (const pbId of FEATURED_PLAYBOOK_IDS) pushIfFound(`playbook:${pbId}`);
    // Quick actions
    for (const actionId of FEATURED_ACTION_IDS) pushIfFound(`action:${actionId}`);

    return featured.slice(0, limit);
  }

  const categoryItems = index.filter((item) => item.kind === category);
  const priorityIds: string[] =
    category === "case"
      ? FEATURED_CASE_SLUGS.map((s) => `case:${s}`)
      : category === "playbook"
        ? FEATURED_PLAYBOOK_IDS.map((id) => `playbook:${id}`)
        : category === "lab"
          ? ["lab:25"]
          : FEATURED_ACTION_IDS.map((id) => `action:${id}`);

  const priorityRank = new Map(priorityIds.map((id, idx) => [id, idx]));
  const sorted = [...categoryItems].sort((a, b) => {
    const ra = priorityRank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const rb = priorityRank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return ra - rb;
  });

  return sorted.slice(0, limit);
}

export function countMatchesByCategory(
  index: SearchItem[],
  query: string,
): Record<SearchCategory, number> {
  const counts: Record<SearchCategory, number> = {
    all: 0,
    case: 0,
    playbook: 0,
    lab: 0,
    action: 0,
  };
  const tokens = tokenize(query);

  for (const item of index) {
    if (tokens.length > 0 && !matchesAllTokens(item, tokens)) continue;
    counts[item.kind] += 1;
    counts.all += 1;
  }

  return counts;
}

export function searchItems(
  index: SearchItem[],
  query: string,
  category: SearchCategory = "all",
  limit = 24,
): SearchItem[] {
  if (limit <= 0) return [];

  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return getCuratedDefaults(index, category, limit);
  }

  const queryNorm = tokens.join(" ");
  const scored: Array<{ item: SearchItem; score: number; order: number }> = [];

  for (let i = 0; i < index.length; i++) {
    const item = index[i];
    if (category !== "all" && item.kind !== category) continue;
    if (!matchesAllTokens(item, tokens)) continue;
    scored.push({
      item,
      score: scoreItem(item, tokens, queryNorm),
      order: i,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const kindDiff = KIND_ORDER[a.item.kind] - KIND_ORDER[b.item.kind];
    if (kindDiff !== 0) return kindDiff;
    return a.order - b.order;
  });

  return scored.slice(0, limit).map((entry) => entry.item);
}
