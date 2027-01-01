# Experiment engine

## Trial protocol

Persist the learner's prediction, explicit execution mode and immutable configuration. Run local trials serially. Repeat from fresh lab storage with the same seed, generator version, product and customer counts, initial orders and workload recipe. Do not reuse the platform's persistence or job queue as experiment infrastructure.

1. Check runner capabilities and resource limits before starting. Reject unsafe live settings and unavailable dependencies. Never silently substitute simulation.
2. Allocate an isolated Compose project. Split a fixed database CPU, RAM and connection budget across instances. Record service versions, hardware and configured budgets. Shared Docker Desktop resources can distort comparisons.
3. Stream deterministic synthetic data into PostgreSQL and run ANALYZE. Collect a representative query plan outside the timed window. Boot Redis only when requested.
4. Warm up separately using reads. Empty Redis immediately before cold trials. Warm trials retain preloaded entries. This does not control operating system or database page caches.
5. Schedule one API request per k6 iteration, parameterised by iteration number. RPS means target arrivals per second, VUs cap in-flight work. The active population selects customer keys independently of registered population. Show the cost of skew and fan-out.
6. Record observed latency percentiles, successful and failed requests, throughput, scheduling drops, cache activity and container resource samples. Exclude warm-up and probes. Preserve missing measurements as missing. A VU shortage or generator saturation can reduce delivered load. Compare delivered traffic before attributing results to topology.
7. For a failure exercise, stop only the selected PostgreSQL service, restore it after a bounded outage and probe actual database availability. Distinguish cached responses from successful database access. Compare fault trials separately.
8. Verify committed data independently of HTTP latency, then tear down owned infrastructure on success, timeout, failure and cancellation. Retain results independently of ephemeral volumes.

## Interpretation

Compare single versus multiple instances, monthly partitions and caching independently. Record configuration differences. Discuss overhead for small datasets, cross-shard reads, cold caches, hotspots and resource dilution. Never infer an improvement from a toggle or claim causality across multiple changes. Keep each trial's percentiles separate. Simulation predictions are model outputs and cannot validate live infrastructure.

## Reading the evidence
The model uses a serialized queue per shard, an independent VU pool and synthetic millisecond service-time formulas. The indexed lookup grows with log2 of the eligible row count. Scans grow linearly. Global reads wait for the slowest queue. The model applies a fixed coordination cost, 5-second cache TTL and a 2-second timeout. Warm-up preloads model keys only. It cannot estimate a particular production host.

Live requests use k6 scenario iteration indices. Shard request counts are inferred logical routes excluding observed cache hits. The request log retains the latest 30 outcomes. Query plans come from separate illustrative queries. Percentiles include attempts with error responses. The live summary divides attempts by configured seconds, and reports successful, failed and dropped counts separately. Sampled CPU sums percentages across app, Redis and databases and may exceed 100%. Summary CPU is the sample mean and memory is the peak sampled aggregate MiB. Network and block counters are cumulative container I/O including setup. Connections report pooled sockets. Cache hit rate covers labelled hits and misses. Redis cold starts clear keys without evicting PostgreSQL pages.

Repeated trials preserve separate summaries and JSON sample series. The UI shows the last trial. Manual paired alternation, source machine contention, incomplete delivery, fault timing and model assumptions limit causal claims. No price estimate, server-side distributed tracing or automatic statistical significance claim is produced.
