import type { Config } from "./index";

export type CaseDomain =
  | "Frontier AI & LLM Systems"
  | "Commerce & Marketplaces"
  | "Databases & Sharding"
  | "Caching & Edge"
  | "Payments & Ledgers"
  | "Messaging & Streaming"
  | "Search, Feeds & Recommendations"
  | "Reliability, Sync & Infrastructure";

export type Region =
  | "Global"
  | "North America"
  | "Europe"
  | "India"
  | "APAC"
  | "Latin America";

export interface Playbook {
  id: string;
  number: string;
  title: string;
  problem: string;
  domain: CaseDomain;
}

export interface CaseStudy {
  id: number;
  slug: string;
  playbookId: string;
  title: string;
  company: string;
  region: Region;
  domain: CaseDomain;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | "Expert";
  labId: number;
  summary: string;
  pickWhen: string;
  architectureConcept: string;
  tradeoff: string;
  failureMode: string;
  metricsToWatch: string[];
  blogTitle: string;
  sourceUrl: string;
  preset: Partial<Config>;
}

export interface PlaybookLibrary {
  playbooks: Playbook[];
  cases: CaseStudy[];
}

export const PLAYBOOKS: Playbook[] = [
  {
    id: "frontier-inference-caching",
    number: "01",
    title: "Long-context prompts and KV cache thrash at frontier model scale",
    problem:
      "Repeated system prompts, long documents, and prefix misses saturate GPU prefill compute and drive up time-to-first-token.",
    domain: "Frontier AI & LLM Systems",
  },
  {
    id: "agent-orchestration-evals",
    number: "02",
    title: "Multi-agent tool calls, context bloat, and unreliable completions",
    problem:
      "Unbounded tool loops, noisy context windows, and unverified outputs cause latency blowups and silent quality regressions.",
    domain: "Frontier AI & LLM Systems",
  },
  {
    id: "moe-distributed-training",
    number: "03",
    title: "All-to-all communication bottlenecks in frontier training and serving",
    problem:
      "Mixture-of-Experts routing, pipeline bubbles, and memory bandwidth walls stall cluster utilization unless compute and network overlap.",
    domain: "Frontier AI & LLM Systems",
  },
  {
    id: "flash-sales-inventory",
    number: "04",
    title: "Flash sales, hot listings, and overselling scarce inventory",
    problem:
      "Millions of buyers hit the same SKU or listing simultaneously, turning row locks and cold caches into checkout failures.",
    domain: "Commerce & Marketplaces",
  },
  {
    id: "marketplace-pricing-matching",
    number: "05",
    title: "Real-time availability, dispatch matching, and federated graphs",
    problem:
      "Combining geo-spatial supply, dynamic pricing, and dozens of backend services under tight p95 budgets leads to fan-out stalls.",
    domain: "Commerce & Marketplaces",
  },
  {
    id: "postgres-horizontal-sharding",
    number: "06",
    title: "Single primary PostgreSQL hits write, vacuum, and storage ceilings",
    problem:
      "One database server eventually runs out of IOPS, WAL throughput, and connection headroom, forcing zero-downtime horizontal sharding.",
    domain: "Databases & Sharding",
  },
  {
    id: "hot-partitions-wide-column",
    number: "07",
    title: "Hot partitions and unbounded rows break distributed storage",
    problem:
      "Skewed partition keys, huge channels, and background compaction spikes create tail latency cliffs even when average cluster CPU looks low.",
    domain: "Databases & Sharding",
  },
  {
    id: "cache-stampede-invalidation",
    number: "08",
    title: "Cache stampedes, thundering herds, and stale reads under load",
    problem:
      "When a popular key expires or a region fails over, thousands of concurrent misses slam the origin database simultaneously.",
    domain: "Caching & Edge",
  },
  {
    id: "global-edge-proxy",
    number: "09",
    title: "Edge routing, programmable proxies, and multi-tier caching",
    problem:
      "Serving global traffic with sub-50 ms response times requires memory-safe proxies, request coalescing, and regional cache hierarchy.",
    domain: "Caching & Edge",
  },
  {
    id: "idempotent-payments",
    number: "10",
    title: "Network retries risk double charges and partial payment state",
    problem:
      "Mobile timeouts and webhook replays cause duplicate payment attempts unless idempotency keys and atomic state transitions guard every write.",
    domain: "Payments & Ledgers",
  },
  {
    id: "immutable-ledgers-reconciliation",
    number: "11",
    title: "Drifting account balances and unverified financial settlement",
    problem:
      "Mutable balance columns hide concurrency bugs and audit gaps; financial systems rely on double-entry ledgers and continuous reconciliation.",
    domain: "Payments & Ledgers",
  },
  {
    id: "high-throughput-event-logs",
    number: "12",
    title: "Backpressure, consumer lag, and cross-region event replication",
    problem:
      "Decoupled pipelines back up when downstream consumers slow down or broker partitions become unbalanced across regions.",
    domain: "Messaging & Streaming",
  },
  {
    id: "realtime-messaging-presence",
    number: "13",
    title: "Low-latency fan-out for chat, notifications, and live presence",
    problem:
      "Delivering messages reliably to millions of concurrent connections requires careful connection sharding, ordering, and reconnect replay.",
    domain: "Messaging & Streaming",
  },
  {
    id: "timeline-feed-fanout",
    number: "14",
    title: "Fan-out on write vs. fan-out on read for social feeds",
    problem:
      "Celebrity accounts with millions of followers break naive write fan-out, while pure read-time assembly overloads storage.",
    domain: "Search, Feeds & Recommendations",
  },
  {
    id: "realtime-search-ranking",
    number: "15",
    title: "Semantic search, embeddings, and fresh recommendation ranking",
    problem:
      "Combining lexical indexes, vector retrieval, and real-time user behavior without stale features or excessive tail latency.",
    domain: "Search, Feeds & Recommendations",
  },
  {
    id: "retry-storms-overload",
    number: "16",
    title: "Retry storms, cascading timeouts, and overload collapse",
    problem:
      "Aggressive retries multiply traffic during a partial outage, turning a brief brownout into a full-fleet collapse.",
    domain: "Reliability, Sync & Infrastructure",
  },
  {
    id: "cell-based-blast-radius",
    number: "17",
    title: "Unbounded blast radius and multi-region failover",
    problem:
      "Shared global clusters allow one noisy tenant or bad deploy to take down every customer unless workloads are isolated into cells.",
    domain: "Reliability, Sync & Infrastructure",
  },
  {
    id: "multiplayer-sync-crdt",
    number: "18",
    title: "Real-time multiplayer editing and local-first sync engines",
    problem:
      "Keeping browser state instant while resolving concurrent edits and reconnecting cleanly across unreliable networks.",
    domain: "Reliability, Sync & Infrastructure",
  },
  {
    id: "observability-high-cardinality",
    number: "19",
    title: "High-cardinality telemetry, trace storage, and live debugging",
    problem:
      "Ingesting billions of metrics, logs, and spans without blowing up storage costs or slowing down incident queries.",
    domain: "Reliability, Sync & Infrastructure",
  },
  {
    id: "global-consistency-consensus",
    number: "20",
    title: "Distributed consensus, clock skew, and global transactions",
    problem:
      "Coordinating strongly consistent writes across data centers without sacrificing availability or suffering split-brain.",
    domain: "Databases & Sharding",
  },
];
