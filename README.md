# SystemLab

**Lab 25 • Database sharding** is the first playable experiment. Predict the effect of splitting an order database, implement a router, change one variable at a time and watch a shard fail. Keep an indexed single instance in the comparison. Extra coordination can make the distributed design a worse choice.

The [curriculum](specs/CURRICULUM.md) contains 100 individual specifications. Only Lab 25 has a runtime. Live release acceptance remains open. See [task.todo](task.todo) for test evidence and [the engineering guide](specs/INDEX.md) for the roadmap.

## Run locally

Use Node.js 24.12+ or 26 and npm 11. The repository uses npm workspaces, a package lock and Turborepo. Run from the repository root.

```sh
npm ci
npm run dev
```

Open [SystemLab](http://127.0.0.1:3000) or jump to [the playground](http://127.0.0.1:3000/#Playground). The [OpenAPI description](http://127.0.0.1:4000/v1/openapi.json) is served by the Fastify process. Both bind to loopback only. No credentials are needed. The install hook copies Monaco assets locally. If install scripts are disabled, run `npm run setup`.

**Simulation** needs no Docker. The simulator evaluates a deterministic arrival and queue model and streams results at half a wall-clock second per model second. Values including latency, memory and CPU are illustrative estimates. No physical database correctness verdict is issued.

**Live infrastructure** requires Docker Engine with Compose v2, at least 2 GiB assigned to Docker, image pull access on first use and access to the local temporary directory for read-only mount files. Start Docker before selecting Live infrastructure. The runner checks availability and creates a private project on each trial. The web app, API and k6 do not accept target URLs. No host PostgreSQL, Redis or k6 installation is needed. On an 8 GB Mac begin with the defaults and two shards. The 8 GB profile is a design target awaiting hardware verification.

## A first experiment

1. Open Lab guide. Write a prediction under Predict. Under Build, implement the exact routing signature in the editor or use the plain editor. Start with the visible examples. The hints appear on request.
2. Open Architecture. Keep 1,000 registered customers, 100 active, 500 products, 10,000 historical orders and seed 42. Preview dataset. The preview is a sample. Live generation happens during provisioning.
3. Start with one database, secondary index on, no partitioning and no cache. Run the experiment. The default 10 requests per second is a target arrival rate. Ten virtual users cap parallel work. Neither number is the registered population.
4. Repeat with two databases. Then compare one partitioned database, two partitioned databases and two partitioned databases with Redis. Select three trials when practical. Alternate the order manually across repeat series. Record any dropped iterations.
5. Use Global reads to explore scatter-gather. Compare hotspot and uniform traffic separately. To observe a failure, select two shards and a long enough duration, start a fresh experiment and press Stop shard 0 during measurement. Watch the error count and look for the recovery entry. Redis hits can mask an outage.
6. Open History, compare two runs and export JSON for the full record or CSV for trial summaries. Preserve the mode and seed. Inspect resource limits, failed requests and correctness before inferring a speedup. Complete the Master question.

Live caps are 100,000 registered customers, 20,000 products, 500,000 initial orders, up to four instances, 200 requests/s and 50 VUs. The 10 million customer preset is model-only. The restricted router checks up to 100,000 active IDs. Workloads use deterministic product, customer, operation and history selection. Varying the topology does not reassign the logical workload. No online resharding is performed.

## Storage and cleanup

The default history database is local SQLite at `.systemlab/history.db`. The schema initializes automatically. History includes code applied to experiments. Delete individual runs in History. The guide uses local browser storage. Reset progress clears learning responses in that browser. Avoid entering secrets. Keep this single-user installation private.

Optional dedicated PostgreSQL history can be used instead. Use the same shell for these commands. Save the generated password securely for future sessions if retaining this volume. Changing stores does not copy history.

```sh
export SYSTEMLAB_DB_PASSWORD="$(openssl rand -hex 24)"
export SYSTEMLAB_DATABASE_URL="postgres://systemlab:${SYSTEMLAB_DB_PASSWORD}@127.0.0.1:55432/systemlab"
npm run infra:up
npm run db:migrate
npm run dev
```

Normal completion, cancellation and faults invoke trial cleanup. Stop the platform with Ctrl+C. After an interrupted live run, stop other local SystemLab runners before using `npm run cleanup` to remove abandoned trial containers, volumes and networks. With optional PostgreSQL configured, `npm run infra:down` also stops the platform database while retaining the history volume.

## Validation

```sh
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run test:benchmark
npm run build
npm run check:install
```

The offline benchmark suite validates Compose configuration, the service bundle, fixed destinations, resource parsing and audit invariants. It needs the Docker CLI with Compose. It skips live trials. To exercise real services and Playwright on a Docker-enabled development machine, first stop the development servers to free both ports.

```sh
npm run test:live
npx playwright install chromium
npm run test:e2e
```

Live tests start multiple independent private trials. Browser tests create local simulation history. Never treat a skipped test, a model output or a successful build as a live performance result.
