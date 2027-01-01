# Execution security

## Local trust boundary

The initial runner is for one trusted local learner. Bind the control plane to loopback. Do not expose it to a LAN or the public internet. Docker access is privileged. Keep it in trusted runner code and never mount the Docker socket into learner or experiment containers. Remote multi-tenancy requires a separate deployment review.

- Accept only bounded numeric and enumerated configuration. Construct service names, images, commands and routes from trusted templates. Never accept target URLs, Docker options, scripts or shell fragments.
- Use a fresh project per trial, private networking without published ports and a fixed k6 destination with redirects disabled. The only generated traffic goes to the lab. Provision dependencies before starting traffic.
- Bound CPU, memory, processes, concurrency, execution time, workload and dataset size. Reject unsupported profiles. Do not run learner source in the platform server, workload driver or reference service.
- Target faults by validated shard number within the current project. Recover automatically. Cancel traffic and clean only runner-owned containers, networks and ephemeral storage. Keep platform records separate.
- Treat logs and submitted code as untrusted display data. Never write secrets to run metadata or exported telemetry. Use synthetic identities and test currency exclusively.

## Before remote execution

Require authenticated ownership checks, per-user quotas, independent sandbox workers with denied egress, bounded filesystems, audited privileged operations, cancellation, orphan reconciliation, administrative controls and isolation tests across tenants. A Compose network alone is insufficient for executing untrusted code.
