# Delivery gates
Each gate depends on the preceding release evidence. Shared SDK work can proceed in parallel after contract review.
0. Capture specifications, 100 lab briefs, ADRs, dependency inventory and work log.
1. Open the application, validate the catalogue and persist a run.
2. Generate seeded commerce data and check referential integrity.
3. Run a real k6 baseline with observed telemetry and cleanup.
4. Compare indexing, range partitions, physical shards and cache under matched load.
5. Complete the router, fault, assessment and comparison journey.
6. Pass the full live acceptance suite on a constrained Mac.
7. Measure load balancing and application failure across multiple servers.
8. Implement synthetic payment intents, idempotent capture, balanced minor-unit postings, refunds, signed webhook replay, settlement and reconciliation. Exercise lost responses, reordered events and concurrent debits.
9. Introduce queues, inventory races, flash sales and search and recommendation experiments with fixed judgments and temporal holdouts.
10. Measure retries, failover, replication, circuit breakers and recovery under network faults.
11. Validate remote isolation, quotas and consent before sharing portfolios.
12. Release the remaining catalogue incrementally against the SDK criteria.
