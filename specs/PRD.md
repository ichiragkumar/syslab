# Product requirements
An engineer investigating slow order history needs a repeatable way to test distribution, estimate operational cost and explain failures. A novice needs a guided first run without configuring cloud accounts. Experienced learners need access to underlying plans and evidence.
## First release
Start in lab 25. Record a prediction. Generate a reproducible cohort and order history. Run a single database, rerun with physical shards and independently vary monthly partitioning and Redis. Inspect measured latency, throughput, resource usage and persisted orders during an outage and recovery. Submit a router, compare results, save and reopen them and reclaim infrastructure. A correct conclusion may favor a single instance.
## Success
Every one of these steps must work locally for live acceptance. Simulation can teach on a constrained laptop. It must be visibly identified in history, exports and comparisons. Missing observations must stay absent. No real customers, payment credentials or external load targets. Keep learning data local, support deletion and avoid third party analytics.
