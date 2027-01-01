# Inspect a million customers in PostgreSQL

This exercise creates real synthetic customers, products and orders in a dedicated local PostgreSQL 17 database. The command takes a **target number of registered customers**. This is independent of active customers, virtual users and requests per second. It does not run a load test.

## First run

Use Node.js 24.12+ and npm 11. Start Docker Desktop or a local Docker Engine with Compose v2. Use a local Docker context. From the repository root, run the following commands.

```sh
npm ci
npm run db:seed -- 1M
npm run dev
```

The seed command starts PostgreSQL, inserts the rows, builds statistics and verifies them before it reports success. It requires the initial image download or a cached postgres:17-alpine image. The service binds to 127.0.0.1 on port 55433. It has a 768 MiB memory ceiling and a 1.5 CPU quota. Leave several GB of free space for the database, indexes and write-ahead log. Check Docker disk availability before increasing the target.

Open [SystemLab](http://127.0.0.1:3000). Query customer 42 in the database explorer. The lookup uses the customer ID and order date index. It returns synthetic amounts in minor currency units, ordered by date and ID. The displayed elapsed time covers one SQL query round trip. The service requests an execution plan with buffer usage separately. A single observation cannot predict p95 under load.

## Grow the same store

While the application is running, use a second terminal at the repository root.

```sh
npm run db:seed -- 2M
npm run db:seed -- verify
```

The table below shows expected counts, which you can compare with the actual command output.

| Target | Customers | Products | Orders |
| --- | ---: | ---: | ---: |
| 1M | 1,000,000 | 10,000 | 2,000,000 |
| 2M | 2,000,000 | 10,000 | 4,000,000 |
| 3M | 3,000,000 | 10,000 | 6,000,000 |

Use 3M, 4M or any positive whole number up to 10M. An integer such as 10000 works for a small test. Each customer receives two orders. IDs, product assignments, prices and dates use deterministic integer formulas with seed 42. Customer 42 keeps the same order history as the store grows. After growing to 2M, try customer 1,000,001 as well.

The script commits 50,000 customers per batch. Rerunning the same command resumes after interruption. A smaller target preserves existing rows. The script verifies SQL counts, contiguous positive identifiers and the expected order count. Keys and constraints enforce parentage. The database records a verification timestamp after the audit. A subsequent change to any dataset table invalidates that record until another successful verification. An offline database cannot report a ready status.

For an independent count, run the following SQL from the repository root.

```sh
docker compose -f infra/dataset.yml exec -T store psql -U labseed -d labstore -c 'SELECT (SELECT count(*) FROM customers) AS customers, (SELECT count(*) FROM products) AS products, (SELECT count(*) FROM orders) AS orders'
```

## Stop, restart and test

```sh
npm run db:stop
npm run db:seed -- verify
LIVE_SEED_TEST=1 node --import tsx --test tests/seed.test.ts
```

Stopping retains the Docker volume. Verification starts PostgreSQL again. The optional test creates a separate temporary schema and checks interrupted work, additive growth, repeated targets and count failures. The generated password lives in the ignored file `.systemlab/dataset-password`. Keep this file private and with the installation. Replacing it will prevent login to the existing volume.

The store is separate from platform history and disposable benchmark containers. Shard comparisons provision fresh databases with their own limits and seeds. The store stays intact when a temporary shard fails or an experiment is cleaned up.
