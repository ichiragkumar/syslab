# SystemLab curriculum

The catalogue lists design targets. Only labs with executed release checks can become VERIFIED. A planned entry opens a specification, with no promise of a working runtime. The machine-readable [catalogue](../packages/contracts/catalogue.json) and numbered specifications share stable IDs. Update both together.

## Learning paths

- For a first experiment, start with client-server requests (1), saturation (9), data modelling (11) and indexing (12). Follow the prerequisite links for supporting topics.
- The first six focused labs are indexing (12), range partitioning (22), sharding (25), distributed caching (32), load balancing (51) and payment gateway architecture (81). The MVP starts with 25 and uses several other techniques as controls. A working control does not complete its standalone lab.
- For reliability, follow service failures (55–60), delivery guarantees (66–68) and reconciliation (89). For capstones, select a system in module 10 and defend a design under a fixed budget.

## Assessment and evidence

Prerequisites guide study without blocking experienced learners. Beginner exercises isolate a single boundary. Intermediate exercises compare implementations. Advanced exercises coordinate resources under failure. Expert challenges require an end-to-end design defence.

Each specification uses the [SDK lifecycle](LAB-SDK.md). Retain a prediction, code revision, test outcomes, requested hints, run IDs, comparison and final explanation. Provide a typed stub and visible test before hints. Reveal the violated invariant first, then a relevant trace or boundary case. Grade an unseen case, diagnosis of an observed failure and an interview answer defending the design. Require correctness before rewarding performance.

Keep simulated and live trials separate. Repeat a baseline and a single change with identical seeds, traffic and aggregate budgets. Record any unavoidable differences. An optimisation can lose. Preserve regressions and explain uncertainty. Restore faults and release isolated resources even after cancellation. Use only synthetic data, isolated targets and fictional balances.


## Module 1 · Engineering fundamentals

- [001 · Client-server architecture](../labs/001.md) — Beginner · PLANNED
- [002 · HTTP and HTTPS](../labs/002.md) — Beginner · PLANNED
- [003 · REST APIs](../labs/003.md) — Beginner · PLANNED
- [004 · RPC and gRPC](../labs/004.md) — Intermediate · PLANNED
- [005 · WebSockets and Server-Sent Events](../labs/005.md) — Intermediate · PLANNED
- [006 · DNS resolution](../labs/006.md) — Beginner · PLANNED
- [007 · TCP and UDP](../labs/007.md) — Beginner · PLANNED
- [008 · Reverse proxies](../labs/008.md) — Beginner · PLANNED
- [009 · Latency versus throughput](../labs/009.md) — Beginner · PLANNED
- [010 · Concurrent and parallel processing](../labs/010.md) — Intermediate · PLANNED

## Module 2 · Databases and storage

- [011 · SQL versus NoSQL](../labs/011.md) — Intermediate · PLANNED
- [012 · Database indexing](../labs/012.md) — Intermediate · PLANNED
- [013 · B-tree and hash indexes](../labs/013.md) — Intermediate · PLANNED
- [014 · Query optimisation and execution plans](../labs/014.md) — Intermediate · PLANNED
- [015 · ACID transactions](../labs/015.md) — Intermediate · PLANNED
- [016 · Transaction isolation levels](../labs/016.md) — Advanced · PLANNED
- [017 · Database locks and deadlocks](../labs/017.md) — Advanced · PLANNED
- [018 · Optimistic versus pessimistic locking](../labs/018.md) — Advanced · PLANNED
- [019 · Database connection pooling](../labs/019.md) — Intermediate · PLANNED
- [020 · Normalisation and denormalisation](../labs/020.md) — Intermediate · PLANNED

## Module 3 · Database scaling

- [021 · Horizontal versus vertical scaling](../labs/021.md) — Intermediate · PLANNED
- [022 · Range-based table partitioning](../labs/022.md) — Intermediate · PLANNED
- [023 · Hash-based table partitioning](../labs/023.md) — Intermediate · PLANNED
- [024 · List-based table partitioning](../labs/024.md) — Intermediate · PLANNED
- [025 · Database sharding](../labs/025.md) — Advanced · IN PROGRESS
- [026 · Consistent hashing](../labs/026.md) — Advanced · PLANNED
- [027 · Shard routing](../labs/027.md) — Advanced · PLANNED
- [028 · Hot shards and rebalancing](../labs/028.md) — Advanced · PLANNED
- [029 · Primary-replica replication](../labs/029.md) — Advanced · PLANNED
- [030 · Multi-region database replication](../labs/030.md) — Advanced · PLANNED

## Module 4 · Caching

- [031 · In-memory caching](../labs/031.md) — Intermediate · PLANNED
- [032 · Distributed caching](../labs/032.md) — Intermediate · PLANNED
- [033 · Multi-level caching](../labs/033.md) — Advanced · PLANNED
- [034 · Cache-aside pattern](../labs/034.md) — Intermediate · PLANNED
- [035 · Read-through and write-through caching](../labs/035.md) — Advanced · PLANNED
- [036 · Write-behind caching](../labs/036.md) — Advanced · PLANNED
- [037 · LRU and LFU eviction policies](../labs/037.md) — Intermediate · PLANNED
- [038 · Cache invalidation](../labs/038.md) — Advanced · PLANNED
- [039 · Cache stampede and cache penetration](../labs/039.md) — Advanced · PLANNED
- [040 · Distributed cache consistency](../labs/040.md) — Advanced · PLANNED

## Module 5 · Distributed systems

- [041 · CAP theorem](../labs/041.md) — Advanced · PLANNED
- [042 · Strong and eventual consistency](../labs/042.md) — Advanced · PLANNED
- [043 · Quorum-based systems](../labs/043.md) — Advanced · PLANNED
- [044 · Consensus and Raft](../labs/044.md) — Advanced · PLANNED
- [045 · Leader election](../labs/045.md) — Advanced · PLANNED
- [046 · Distributed locks and fencing tokens](../labs/046.md) — Advanced · PLANNED
- [047 · Distributed transactions](../labs/047.md) — Advanced · PLANNED
- [048 · Saga pattern](../labs/048.md) — Advanced · PLANNED
- [049 · Transactional outbox](../labs/049.md) — Advanced · PLANNED
- [050 · Clock synchronisation and logical clocks](../labs/050.md) — Advanced · PLANNED

## Module 6 · Infrastructure and reliability

- [051 · Load balancing algorithms](../labs/051.md) — Intermediate · PLANNED
- [052 · Horizontal application scaling](../labs/052.md) — Advanced · PLANNED
- [053 · API gateways](../labs/053.md) — Advanced · PLANNED
- [054 · Rate limiting algorithms](../labs/054.md) — Intermediate · PLANNED
- [055 · Circuit breakers](../labs/055.md) — Advanced · PLANNED
- [056 · Retries, timeouts and exponential backoff](../labs/056.md) — Advanced · PLANNED
- [057 · Health checks and failure detection](../labs/057.md) — Intermediate · PLANNED
- [058 · Chaos engineering](../labs/058.md) — Advanced · PLANNED
- [059 · Distributed tracing and observability](../labs/059.md) — Advanced · PLANNED
- [060 · Disaster recovery and failover](../labs/060.md) — Advanced · PLANNED

## Module 7 · Messaging and event-driven architecture

- [061 · Message queues](../labs/061.md) — Intermediate · PLANNED
- [062 · Publish-subscribe architecture](../labs/062.md) — Intermediate · PLANNED
- [063 · Event-driven microservices](../labs/063.md) — Advanced · PLANNED
- [064 · Kafka topics and partitions](../labs/064.md) — Advanced · PLANNED
- [065 · Consumer groups and offsets](../labs/065.md) — Advanced · PLANNED
- [066 · At-least-once and at-most-once delivery](../labs/066.md) — Advanced · PLANNED
- [067 · Effectively-once processing](../labs/067.md) — Advanced · PLANNED
- [068 · Dead-letter queues](../labs/068.md) — Advanced · PLANNED
- [069 · Event sourcing](../labs/069.md) — Advanced · PLANNED
- [070 · CQRS](../labs/070.md) — Advanced · PLANNED

## Module 8 · Search and recommendations

- [071 · PostgreSQL full-text search](../labs/071.md) — Intermediate · PLANNED
- [072 · Inverted indexes](../labs/072.md) — Intermediate · PLANNED
- [073 · Distributed search engines](../labs/073.md) — Advanced · PLANNED
- [074 · Autocomplete and prefix search](../labs/074.md) — Intermediate · PLANNED
- [075 · Fuzzy search and typo tolerance](../labs/075.md) — Advanced · PLANNED
- [076 · Search relevance and ranking](../labs/076.md) — Advanced · PLANNED
- [077 · Content-based recommendations](../labs/077.md) — Advanced · PLANNED
- [078 · Collaborative filtering](../labs/078.md) — Advanced · PLANNED
- [079 · Popularity-based recommendations](../labs/079.md) — Intermediate · PLANNED
- [080 · Hybrid recommendations and vector search](../labs/080.md) — Advanced · PLANNED

## Module 9 · Payments and financial infrastructure

- [081 · Payment gateway architecture](../labs/081.md) — Intermediate · PLANNED
- [082 · Payment lifecycle state machines](../labs/082.md) — Intermediate · PLANNED
- [083 · Double-entry accounting ledgers](../labs/083.md) — Intermediate · PLANNED
- [084 · Idempotent payment APIs](../labs/084.md) — Advanced · PLANNED
- [085 · Wallet and balance management](../labs/085.md) — Advanced · PLANNED
- [086 · Concurrent payment processing](../labs/086.md) — Advanced · PLANNED
- [087 · Webhook delivery and verification](../labs/087.md) — Advanced · PLANNED
- [088 · Refunds and reversals](../labs/088.md) — Advanced · PLANNED
- [089 · Payment reconciliation](../labs/089.md) — Advanced · PLANNED
- [090 · Settlement and payout systems](../labs/090.md) — Advanced · PLANNED

## Module 10 · Complete system design challenges

- [091 · URL shortener](../labs/091.md) — Expert · PLANNED
- [092 · Distributed rate limiter](../labs/092.md) — Expert · PLANNED
- [093 · Real-time messaging platform](../labs/093.md) — Expert · PLANNED
- [094 · Social media news feed](../labs/094.md) — Expert · PLANNED
- [095 · Video streaming platform](../labs/095.md) — Expert · PLANNED
- [096 · Ride-hailing platform](../labs/096.md) — Expert · PLANNED
- [097 · Food delivery platform](../labs/097.md) — Expert · PLANNED
- [098 · Flash-sale ticket booking system](../labs/098.md) — Expert · PLANNED
- [099 · Distributed e-commerce marketplace](../labs/099.md) — Expert · PLANNED
- [100 · Large-scale payment processing platform](../labs/100.md) — Expert · PLANNED
