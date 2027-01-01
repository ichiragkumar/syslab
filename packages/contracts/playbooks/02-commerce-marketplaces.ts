import type { CaseStudy } from "../playbooks";

export const commerceMarketplaceCases: CaseStudy[] = [
  {
    id: 14,
    slug: "airbnb-mussel-derived-kv-store",
    playbookId: "marketplace-pricing-matching",
    title: "Mussel distributed key-value store for derived marketplace data",
    company: "Airbnb",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Advanced",
    labId: 25,
    summary:
      "Airbnb serves ~4,000 derived tables (~130 TB) of Spark-computed user profiles, pricing features, and ranking signals through Mussel, a leaderless HRegion key-value store managing 1,024 Apache Helix logical shards backed by a 1,024-partition Kafka write-ahead log for sub-8 ms p95 reads.",
    pickWhen:
      "Read-heavy marketplace services need low-latency lookups over offline Spark snapshots merged with real-time event streams without write spikes starving online reads.",
    architectureConcept:
      "Hash-partitioned 1,024 logical shards mapped to physical storage nodes via Apache Helix, paired with leaderless Kafka WAL replication so every replica applies updates in partition order and serves reads.",
    tradeoff:
      "Routing mutations asynchronously through Kafka smooths read-path latency and scales reads across all replicas, but gives up linearizable read-after-write consistency in favor of eventual convergence.",
    failureMode:
      "Kafka consumer lag or bulk Spark snapshot loads saturate local HRegion compaction I/O, causing stale derived features and tail latency spikes across dependent search and pricing services.",
    metricsToWatch: [
      "p95/p99 point-read latency (<8 ms target)",
      "Kafka per-partition replication lag",
      "Helix shard rebalance state and replica availability",
      "HRegion compaction queue depth and disk IOPS",
    ],
    blogTitle: "Mussel: Airbnb’s Key-Value Store for Derived Data",
    sourceUrl:
      "https://medium.com/airbnb-engineering/mussel-airbnbs-key-value-store-for-derived-data-406b9fa1b296",
    preset: {
      mode: "simulation",
      shards: 8,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 400000,
      active: 120000,
      products: 20000,
      orders: 4000000,
      rps: 320,
      vus: 80,
      duration: 30,
      warmup: 10,
      reads: 92,
      pattern: "uniform",
    },
  },
  {
    id: 15,
    slug: "airbnb-viaduct-graphql-data-mesh",
    playbookId: "marketplace-pricing-matching",
    title: "Viaduct federated GraphQL data-oriented service mesh",
    company: "Airbnb",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Advanced",
    labId: 53,
    summary:
      "Airbnb replaced tangled procedure-oriented microservice fan-out with Viaduct, a central GraphQL data-oriented service mesh hosting team-owned tenant modules and re-entrant fragment composition across 80+ core marketplace entities.",
    pickWhen:
      "Product endpoints stitch listing, host, review, and pricing data from dozens of microservices and schema changes require multi-week coordination across presentation and data tiers.",
    architectureConcept:
      "Single unified GraphQL schema backed by isolated multi-tenant modules, serverless derived-field resolvers, and re-entrant query execution that abstracts downstream service topology from callers.",
    tradeoff:
      "Centralizing execution and schema composition eliminates boilerplate RPC glue and N+1 client waterfalls, but concentrates blast radius and memory pressure inside the shared GraphQL runtime.",
    failureMode:
      "Deeply nested re-entrant queries or an unbatched resolver triggers downstream RPC amplification, exhausting thread pools and pushing p95 hydration latency past gateway deadlines.",
    metricsToWatch: [
      "Resolver fan-out count per GraphQL operation",
      "p95/p99 end-to-end query execution latency",
      "DataLoader batch efficiency and cache hit ratio",
      "Per-tenant module error rate and timeout budget",
    ],
    blogTitle:
      "Taming Service-Oriented Architecture Using a Data-Oriented Service Mesh",
    sourceUrl:
      "https://medium.com/airbnb-engineering/taming-service-oriented-architecture-using-a-data-oriented-service-mesh-da771a841344",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: false,
      cache: true,
      warmCache: true,
      index: true,
      aggregate: true,
      users: 250000,
      active: 80000,
      products: 15000,
      orders: 2000000,
      rps: 260,
      vus: 75,
      duration: 30,
      warmup: 8,
      reads: 85,
      pattern: "random",
    },
  },
  {
    id: 16,
    slug: "airbnb-himeji-centralized-authorization",
    playbookId: "marketplace-pricing-matching",
    title: "Himeji centralized Zanzibar-style authorization system",
    company: "Airbnb",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Expert",
    labId: 33,
    summary:
      "Airbnb moved scattered presentation-layer permission logic into data services calling Himeji, a Zanzibar-inspired authorization tuple store serving 850k entities/sec at ~12 ms p99 latency and 99.999% availability.",
    pickWhen:
      "Multiple marketplace surfaces access the same sensitive listing, reservation, and payout records and read-time cross-service permission fan-out causes authorization drift and latency cliffs.",
    architectureConcept:
      "Write-time permission fan-out into entity#relation@principal tuples evaluated via YAML set-algebra rules over a three-tier stack: stateless orchestration, sharded in-memory cache, and Aurora storage.",
    tradeoff:
      "Pre-materializing authorization tuples on resource mutation makes read checks fast and uniform across every data service, at the cost of extra write amplification and strict cache-invalidation discipline.",
    failureMode:
      "Stale sharded cache entries or missed mutation events allow revoked co-hosts to retain read/write access, while cache cold-starts drive hot-entity check traffic straight into Aurora.",
    metricsToWatch: [
      "Authorization check p99 latency (~12 ms SLO)",
      "Sharded in-memory cache hit ratio",
      "Tuple write-to-visibility propagation delay",
      "Check API availability (99.999% target) and fallback denials",
    ],
    blogTitle:
      "Himeji: A Scalable Centralized System for Authorization at Airbnb",
    sourceUrl:
      "https://medium.com/airbnb-engineering/himeji-a-scalable-centralized-system-for-authorization-at-airbnb-341664924574",
    preset: {
      mode: "simulation",
      shards: 8,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 500000,
      active: 150000,
      products: 10000,
      orders: 3000000,
      rps: 420,
      vus: 90,
      duration: 30,
      warmup: 10,
      reads: 95,
      pattern: "hotspot",
    },
  },
  {
    id: 17,
    slug: "airbnb-realtime-listing-availability-pricing",
    playbookId: "flash-sales-inventory",
    title: "Real-time listing availability and calendar pricing under peak demand",
    company: "Airbnb",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Advanced",
    labId: 18,
    summary:
      "Because every listing night is unique and perishable, Airbnb pairs transactional MySQL reservation locking with SpinalTap change-data-capture streams over Kafka to keep calendar rules, Smart Pricing, and sharded search indexes synchronized during peak booking windows.",
    pickWhen:
      "Unique date-bound inventory faces concurrent booking attempts and complex host calendar constraints where stale search results cause failed checkouts or double bookings.",
    architectureConcept:
      "Authoritative MySQL reservation transactions enforcing single-owner date locks, coupled with low-latency CDC signaling (SpinalTap -> Kafka) that updates availability calendars, nightly pricing, and Lucene filters.",
    tradeoff:
      "Keeping search and pricing indexes eventually consistent via CDC preserves high read throughput during destination surges, while strict locking on the booking write path protects against double-booking.",
    failureMode:
      "CDC pipeline backlog during holiday spikes leaves booked listings visible in search, causing repeated checkout contention on already-claimed dates and elevated MySQL lock-wait timeouts.",
    metricsToWatch: [
      "Booking conflict / double-book rejection rate",
      "CDC end-to-end propagation lag (booking to search index)",
      "MySQL row lock wait time on hot listing calendars",
      "Checkout conversion drop from stale availability",
    ],
    blogTitle:
      "Capturing Data Evolution in a Service-Oriented Architecture",
    sourceUrl:
      "https://medium.com/airbnb-engineering/capturing-data-evolution-in-a-service-oriented-architecture-72f7c643ee6f",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 300000,
      active: 90000,
      products: 25000,
      orders: 2500000,
      rps: 310,
      vus: 85,
      duration: 30,
      warmup: 8,
      reads: 75,
      pattern: "hotspot",
    },
  },
  {
    id: 18,
    slug: "shopify-podded-multitenant-bfcm",
    playbookId: "flash-sales-inventory",
    title: "Podded multi-tenant architecture for Black Friday flash sales",
    company: "Shopify",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Advanced",
    labId: 28,
    summary:
      "Shopify partitions merchants across fully isolated pods—each with dedicated MySQL and Redis datastores—routed at the edge by Sorting Hat and evacuated across data centers via Pod Mover to absorb Black Friday Cyber Monday spikes without cross-tenant outages.",
    pickWhen:
      "A single celebrity drop or viral merchant flash sale can saturate shared database connections, IOPS, or cache memory and take down unrelated tenants on the same platform.",
    architectureConcept:
      "Cell-like pod isolation enforcing zero cross-pod queries, deterministic shop-to-pod edge routing (Sorting Hat), online shard rebalancing, and per-pod active/recovery failover tooling (Pod Mover).",
    tradeoff:
      "Strict pod boundaries contain blast radius and allow linear horizontal scaling, but prohibit cross-pod SQL joins and require operational automation to move noisy shops between pods without downtime.",
    failureMode:
      "Multiple high-volume merchants land on the same pod before a holiday drop, exhausting MySQL primary write capacity and degrading checkout latency for every co-located store.",
    metricsToWatch: [
      "Per-pod MySQL primary CPU, IOPS, and replication lag",
      "Cross-pod request skew and hot-shop traffic share",
      "Sorting Hat edge routing latency and 5xx rate",
      "Pod Mover failover cutover duration and dropped requests",
    ],
    blogTitle: "A Pods Architecture To Allow Shopify To Scale",
    sourceUrl:
      "https://shopify.engineering/a-pods-architecture-to-allow-shopify-to-scale",
    preset: {
      mode: "simulation",
      shards: 8,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 800000,
      active: 250000,
      products: 50000,
      orders: 8000000,
      rps: 450,
      vus: 110,
      duration: 35,
      warmup: 10,
      reads: 70,
      pattern: "burst",
    },
  },
  {
    id: 19,
    slug: "shopify-flash-sale-checkout-queue-inventory",
    playbookId: "flash-sales-inventory",
    title: "Flash-sale checkout queue and SKIP LOCKED inventory reservations",
    company: "Shopify",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Expert",
    labId: 98,
    summary:
      "To survive flash sales peaking at $5.1M/minute without overselling, Shopify pairs edge Nginx/Lua fair-queue checkout throttling with MySQL SELECT ... FOR UPDATE SKIP LOCKED over a bounded pool of up to 1,000 unit-level reservation rows per item/location.",
    pickWhen:
      "Tens of thousands of buyers race to check out a scarce SKU simultaneously and single-row quantity updates cause lock convoys while separate Redis holds risk inventory-ledger drift.",
    architectureConcept:
      "Edge leaky-bucket admission control with timestamp-fair queuing backed by transactional MySQL unit-row reservation pools (capped at 1,000 rows per SKU/location) using SKIP LOCKED and serialized inline replenishment.",
    tradeoff:
      "One-row-per-unit pools inside MySQL deliver ACID guarantees between payment holds and the inventory ledger without lock contention, but require bounded pool sizing and brief wait spikes when inline replenishment triggers.",
    failureMode:
      "Unbounded pool rows degrade scan performance, or naive random-retry throttling turns checkout into a lottery where early arrivals wait 40 minutes while late arrivals claim remaining stock.",
    metricsToWatch: [
      "Checkout queue wait time distribution and fairness skew",
      "Reservation transaction p99 latency and deadlock count",
      "Inline pool replenishment frequency and contention waits",
      "Oversell / phantom reservation discrepancy rate (must be 0)",
    ],
    blogTitle:
      "We replaced Redis with MySQL for inventory reservations—and it scaled",
    sourceUrl: "https://shopify.engineering/scaling-inventory-reservations",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 500000,
      active: 200000,
      products: 5000,
      orders: 5000000,
      rps: 480,
      vus: 120,
      duration: 30,
      warmup: 10,
      reads: 40,
      pattern: "hotspot",
    },
  },
  {
    id: 20,
    slug: "doordash-realtime-dispatch-matching",
    playbookId: "marketplace-pricing-matching",
    title: "Real-time logistics and MIP-based dasher dispatch matching",
    company: "DoorDash",
    region: "North America",
    domain: "Commerce & Marketplaces",
    difficulty: "Expert",
    labId: 97,
    summary:
      "DoorDash replaced monolithic bipartite matching with a Mixed-Integer Programming (Gurobi) vehicle-routing optimizer split into a stateful coordinator tier and stateless distributed compute workers fed via localized gRPC cluster payloads.",
    pickWhen:
      "On-demand delivery marketplaces must jointly optimize multi-order batching, store prep-time uncertainty, and courier routing every few seconds without hitting solver runtime cliffs during peak dinner surges.",
    architectureConcept:
      "Decoupled stateful logistics coordinator streaming regional cluster slices over gRPC to horizontally scaled stateless MIP compute workers that score ML-predicted prep/travel times and evaluate strategic dispatch delays.",
    tradeoff:
      "Formulating global multi-order routing as a distributed MIP unlocks higher batching efficiency and faster delivery than greedy matching, but requires strict solver time-boxing and fast state sharding to stay within tick budgets.",
    failureMode:
      "Peak events such as Super Bowl Sunday inflate the candidate graph beyond tick time limits, forcing volume limiters that drop batching candidates, stall assignments, and cascade into late deliveries.",
    metricsToWatch: [
      "Dispatch optimization tick runtime (single-digit second SLO)",
      "gRPC localized payload transfer latency and size",
      "Batching rate and courier wait time at merchant",
      "Assignment fallback / solver timeout rate during dinner peaks",
    ],
    blogTitle:
      "How DoorDash Built a Next-Generation Real-Time Dispatch Platform",
    sourceUrl:
      "https://careersatdoordash.com/blog/how-doordash-built-a-next-generation-real-time-dispatch-platform/",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      aggregate: true,
      users: 350000,
      active: 140000,
      products: 15000,
      orders: 4500000,
      rps: 360,
      vus: 95,
      duration: 30,
      warmup: 8,
      reads: 55,
      pattern: "burst",
    },
  },
  {
    id: 21,
    slug: "instacart-realtime-catalog-inventory-availability",
    playbookId: "flash-sales-inventory",
    title: "Real-time catalog inventory availability across retail grocers",
    company: "Instacart",
    region: "North America",
    domain: "Commerce & Marketplaces",
    difficulty: "Intermediate",
    labId: 38,
    summary:
      "Because physical grocery shelves lack exact live inventory feeds across hundreds of millions of store-item combinations, Instacart fuses streaming shopper scan and not-found signals with incremental ML availability scoring and periodic full catalog syncs.",
    pickWhen:
      "A multi-retailer marketplace must represent physical store stock accurately across hundreds of millions of store-SKU pairs despite sparse point-of-sale telemetry and fast-moving perishable goods.",
    architectureConcept:
      "Per-store item availability pipeline combining real-time shopper fulfillment events (found/not-found scans) with hierarchical availability prediction models, fast incremental score updates, and scheduled full syncs for tail items.",
    tradeoff:
      "Filtering incremental updates to actively shopped items lowers compute cost and refreshes hot grocery SKUs rapidly, but requires periodic full-catalog sweeps so previously out-of-stock tail items recover once restocked.",
    failureMode:
      "Lagging score syncs or stale cached availability during weekend grocery rushes allow thousands of orders for depleted staples, driving shopper substitution friction and canceled baskets.",
    metricsToWatch: [
      "Item found rate vs. predicted in-stock probability calibration",
      "Shopper signal ingestion-to-storefront freshness lag",
      "Full-sync completion window for tail and out-of-stock SKUs",
      "Catalog availability read cache hit ratio and p95 latency",
    ],
    blogTitle:
      "Instacart’s Item Availability Architecture: Solving for scale and consistency",
    sourceUrl:
      "https://company.instacart.com/tech-innovation/instacarts-item-availability-architecture-solving-for-scale-and-consistency",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 300000,
      active: 95000,
      products: 50000,
      orders: 3500000,
      rps: 290,
      vus: 70,
      duration: 30,
      warmup: 8,
      reads: 82,
      pattern: "hotspot",
    },
  },
  {
    id: 22,
    slug: "flipkart-big-billion-days-inventory-order-pipeline",
    playbookId: "flash-sales-inventory",
    title: "Big Billion Days flash-sale inventory and order pipeline",
    company: "Flipkart",
    region: "India",
    domain: "Commerce & Marketplaces",
    difficulty: "Advanced",
    labId: 99,
    summary:
      "During 5x–10x Big Billion Days traffic spikes, Flipkart protects its ALTAIR-managed HA MySQL order and inventory pipeline while serving product-page delivery SLAs at 1/10th latency from compact 25-day vendor-pincode capacity bitmaps in Aerospike.",
    pickWhen:
      "Mega-sale bursts multiply browse-to-buy traffic and warehouse order volume simultaneously, threatening both transactional inventory integrity and delivery-promise read latency across thousands of pincodes.",
    architectureConcept:
      "Pre-computed vendor-pincode 25-day availability bitmaps cached in Aerospike to collapse multi-hop SLA lookups, backed by event-driven inventory propagation pipelines and automated MySQL high availability (ALTAIR).",
    tradeoff:
      "Compact bitset caching in Aerospike slashes read latency and memory footprint by 10x during sale peaks, at the cost of asynchronous capacity refresh lag and cohort-based reservation tuning when hubs spill over.",
    failureMode:
      "Static zero-spillage assumptions collapse SLA accuracy below 50% when delivery hubs saturate during flash sales, while ingestion delays in the warehouse-to-booking pipeline cause phantom stockouts or cancellations.",
    metricsToWatch: [
      "Aerospike vendor-pincode bitmap p99 read latency",
      "Delivery SLA promise accuracy during 5x surge days (>80%)",
      "Warehouse-inward to sell-ready inventory propagation lag",
      "ALTAIR MySQL primary failover time and order write error rate",
    ],
    blogTitle: "Showing Delivery SLA at 10x Scale with 1/10th Latency",
    sourceUrl:
      "https://blog.flipkart.tech/showing-delivery-sla-at-10x-scale-with-1-10th-latency-28b17b198cc8",
    preset: {
      mode: "simulation",
      shards: 8,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 900000,
      active: 350000,
      products: 50000,
      orders: 9000000,
      rps: 490,
      vus: 115,
      duration: 35,
      warmup: 10,
      reads: 65,
      pattern: "burst",
    },
  },
  {
    id: 23,
    slug: "swiggy-hyperlocal-delivery-assignment-surge",
    playbookId: "marketplace-pricing-matching",
    title: "Hyperlocal delivery assignment and stress-driven surge pricing",
    company: "Swiggy",
    region: "India",
    domain: "Commerce & Marketplaces",
    difficulty: "Advanced",
    labId: 55,
    summary:
      "Swiggy partitions Indian metros into hyperlocal logistic zones running Integer Linear Program (ILP) batch assignment with Just-In-Time prep alignment, while a real-time fleet stress engine gracefully degrades serviceability radii and applies surge pricing to hold demand-supply equilibrium.",
    pickWhen:
      "Hyperlocal courier supply drops sharply during monsoons or peak dinner hours and naive city-wide assignment or hard shutoffs degrade both delivery SLAs and rider utilization.",
    architectureConcept:
      "Neighborhood-level fleet stress scoring feeding a serviceability platform that trims long last-mile distances and modulates surge multipliers, paired with zone-partitioned ILP batch assignment and JIT dispatch delays.",
    tradeoff:
      "Partitioning cities into independent logistic zones keeps ILP assignment latency low as order volume grows, but sacrifices occasional cross-zone optimal courier matches near zone boundaries.",
    failureMode:
      "Unthrottled long-distance orders during rainstorms exhaust local delivery partners, triggering compounding restaurant wait times, unassignable order queues, and cascading city-wide SLA breaches.",
    metricsToWatch: [
      "Per-zone ILP assignment run latency and batch ratio",
      "Hyperlocal fleet stress tier and serviceability degradation %",
      "Courier wait time at restaurant (JIT arrival delta)",
      "Promised vs. actual delivery time p95 across stress events",
    ],
    blogTitle: "What Serviceability means at Swiggy?",
    sourceUrl:
      "https://bytes.swiggy.com/what-serviceability-means-at-swiggy-c94c1aad352a",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 450000,
      active: 180000,
      products: 20000,
      orders: 5000000,
      rps: 380,
      vus: 100,
      duration: 30,
      warmup: 8,
      reads: 60,
      pattern: "burst",
    },
  },
  {
    id: 24,
    slug: "mercadolibre-latam-peak-commerce-checkout",
    playbookId: "flash-sales-inventory",
    title: "Latin America peak commerce cart and checkout scaling",
    company: "Mercado Libre",
    region: "Latin America",
    domain: "Commerce & Marketplaces",
    difficulty: "Intermediate",
    labId: 34,
    summary:
      "Serving 18 Latin American markets at >3M Add-to-Cart requests/minute (1B+ daily calls) under sub-40 ms budgets, Mercado Libre eliminates render-time fan-out via predictive background caching and runs cart/checkout services on Fury with circuit breakers and predictive auto-scaling.",
    pickWhen:
      "High-intent cart and checkout entry points appear across search and home feeds and synchronous checks against stock, shipping, and eligibility services would collapse during Hot Sale and Black Friday.",
    architectureConcept:
      "Zero-downstream-call render path backed by a predictive background caching pipeline that pre-evaluates stock, location, and item eligibility, protected by Fury platform rate limiting, failover, and predictive scaling.",
    tradeoff:
      "Pre-computing cart eligibility in background caches guarantees sub-40 ms read latency at massive traffic multipliers, but introduces a narrow freshness window that must be re-validated atomically on checkout commit.",
    failureMode:
      "Cache misses or a slow upstream shipping/eligibility microservice triggers synchronous retry cascades during midnight sale drops, breaching 40 ms budgets and blocking checkout entry.",
    metricsToWatch: [
      "Add-to-Cart API p95/p99 latency (<40 ms budget)",
      "Predictive cache hit ratio and stale-eligibility reject rate",
      "Circuit breaker open events and graceful-degradation fallbacks",
      "Fury predictive auto-scale lead time vs. traffic ramp",
    ],
    blogTitle:
      "Add to Cart Everywhere: Taking the Add to Cart Button to Every Corner of Mercado Libre",
    sourceUrl:
      "https://medium.com/mercadolibre-tech/add-to-cart-everywhere-taking-the-add-to-cart-button-to-every-corner-of-mercado-libre-139d439982be",
    preset: {
      mode: "simulation",
      shards: 4,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      users: 600000,
      active: 210000,
      products: 30000,
      orders: 6000000,
      rps: 410,
      vus: 105,
      duration: 30,
      warmup: 10,
      reads: 78,
      pattern: "burst",
    },
  },
  {
    id: 25,
    slug: "uber-h3-spatial-indexing-marketplace-pricing",
    playbookId: "marketplace-pricing-matching",
    title: "H3 hexagonal hierarchical spatial indexing for supply-demand pricing",
    company: "Uber",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Intermediate",
    labId: 96,
    summary:
      "Uber built H3, a 16-resolution icosahedral hexagonal global grid (122 base cells, 12 ocean-placed pentagons), so Uber and Uber Eats bucket millions of moving supply and demand events into uniform cell IDs for fast k-ring aggregation and dynamic surge pricing.",
    pickWhen:
      "Real-time mobility and food-delivery marketplaces must aggregate streaming GPS locations, estimate local supply-demand imbalances, and compute surge prices without expensive point-in-polygon joins.",
    architectureConcept:
      "Discrete hexagonal hierarchical spatial index mapping latitude/longitude coordinates to 64-bit integer cell IDs, enabling O(1) cell bucketing, equidistant neighbor smoothing (k-rings), and multi-resolution rollup.",
    tradeoff:
      "Hexagons minimize movement quantization error and give uniform neighbor distances unlike squares or triangles, but cannot subdivide cleanly into exact child hexagons, requiring approximate parent-child containment.",
    failureMode:
      "Overly fine grid resolution fragments supply counts into noisy zero-driver cells that oscillate surge multipliers, while overly coarse cells bleed airport or stadium surge into quiet adjacent neighborhoods.",
    metricsToWatch: [
      "Per-cell supply/demand aggregation p99 latency",
      "Surge multiplier oscillation across neighboring H3 cells",
      "GPS event ingestion lag into spatial pricing windows",
      "Hot-cell skew and partition balance in streaming aggregators",
    ],
    blogTitle: "H3: Uber’s Hexagonal Hierarchical Spatial Index",
    sourceUrl: "https://www.uber.com/us/en/blog/h3/",
    preset: {
      mode: "simulation",
      shards: 8,
      partition: true,
      cache: true,
      warmCache: true,
      index: true,
      aggregate: true,
      users: 700000,
      active: 220000,
      products: 10000,
      orders: 7000000,
      rps: 440,
      vus: 100,
      duration: 30,
      warmup: 8,
      reads: 70,
      pattern: "hotspot",
    },
  },
  {
    id: 26,
    slug: "etsy-search-catalog-migration-scale",
    playbookId: "marketplace-pricing-matching",
    title: "Search index replication and catalog migration at marketplace scale",
    company: "Etsy",
    region: "Global",
    domain: "Commerce & Marketplaces",
    difficulty: "Beginner",
    labId: 73,
    summary:
      "Across a 100M+ listing handmade catalog, Etsy scaled search from bare-metal Solr (replacing O(N) HTTP replication with BitTorrent seeding) to GKE clusters using Switchboard version-pinned canary rollouts, eliminating permanent 200% blue-green capacity overhead.",
    pickWhen:
      "A large marketplace search fleet must roll out schema, taxonomy, or ranking engine migrations without double-provisioning peak capacity or breaking version compatibility across multi-hop search services.",
    architectureConcept:
      "Version-pinned progressive traffic shifting (Switchboard) between parallel Kubernetes search namespaces backed by automated historical-query smoke tests and peer-distributed index snapshots.",
    tradeoff:
      "Progressive canary shifting cuts steady-state infrastructure overhead from 200% to ~100% and bounds bad-deploy impact, but requires strict per-request version affinity so in-flight queries never mix old and new search tiers.",
    failureMode:
      "Primary-to-replica HTTP index copies saturate NIC bandwidth as catalog size grows, or abrupt flip-flop blue-green cutovers expose cold search caches and broken ranking models to 100% of buyers simultaneously.",
    metricsToWatch: [
      "Search query p95/p99 latency across canary vs. baseline sides",
      "Index build and replica propagation duration",
      "Zero-result rate and relevance regression on replay smoke tests",
      "Version-mismatch RPC errors between search pipeline stages",
    ],
    blogTitle:
      "Improving the Deployment Experience of a Ten-Year Old Application",
    sourceUrl:
      "https://www.etsy.com/codeascraft/improving-the-deployment-experience-of-a-ten-year-old-application",
    preset: {
      mode: "simulation",
      shards: 2,
      partition: false,
      cache: true,
      warmCache: true,
      index: true,
      users: 200000,
      active: 60000,
      products: 50000,
      orders: 1500000,
      rps: 220,
      vus: 60,
      duration: 25,
      warmup: 8,
      reads: 90,
      pattern: "uniform",
    },
  },
];
