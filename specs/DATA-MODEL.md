# Data model

## Platform

Keep learner progress, predictions, challenge submissions, experiment configuration, mode, timestamps, environment, per-trial measurements and correctness findings outside ephemeral lab databases. History must survive teardown and distinguish missing samples from measured zero. Seeds and generator versions are essential for replay. Retain only synthetic data and the minimum progress needed for learning.

## Commerce lab

Generate positive integer identifiers deterministically. The shard owner of a customer and all their orders is customer ID modulo the configured shard count. Replicate the synthetic product catalogue to each instance. Keep logical and physical row counts distinct. Every trial reseeds from scratch, so changing shard count does not migrate a running database.

Orders reference a customer and product locally. Monetary values use integer minor units. Seed dates span a fixed UTC calendar. Partition by monthly order date when enabled. PostgreSQL partitioned uniqueness must include the partition key, so validate logical order IDs across the full dataset separately. Optional secondary indexes accelerate customer and time predicates while primary and referential integrity constraints remain active.

Cache derived query results inside the trial only. Keys must distinguish customer and query scope. Writes invalidate affected results. The source of truth remains PostgreSQL. Verify row ownership, cardinality and write outcomes after traffic stops and before teardown.

## Later modules

Inventory reservations and cart changes need explicit concurrency tests. Payment intents, provider attempts, idempotent event receipts, immutable balanced ledger postings, reconciliation exceptions and payouts belong to a separate synthetic-money boundary. No card data or external provider credentials belong in this schema.

## First slice implementation
Checkout creates a single-item cart per operation and atomically consumes one unit, inserts an order and item and marks the cart closed. The cart ID is the operation key. Inventory starts after the historical dataset with 100,000 available units per product split evenly across shard-local allocations. This avoids cross-shard inventory coordination in the routing experiment. The audit checks each allocation against closed carts, cart and order correspondence, order item presence, ownership, logical uniqueness, prices and acknowledged write IDs. Reservation expiry, interactive multi-item carts and cross-shard inventory transfers are future labs.
