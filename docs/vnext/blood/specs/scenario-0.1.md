# Scenario and strict replay `agent-ready.replay/0.1` (draft, implementation-aligned)

Status: draft for AR-B03; governed by [ADR-0055](../../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md) and the roadmap's replay mode taxonomy.

## Modes (never collapsed)

| Mode                   |       New LLM | Real side effects | Claim                                                                                                                   |
| ---------------------- | ------------: | ----------------: | ----------------------------------------------------------------------------------------------------------------------- |
| Strict recorded replay |            No |                No | Same normalized captured calls/results under declared ordering and replayable inputs; stops at first divergence or gap. |
| Controlled simulation  | No (scripted) |                No | Replays typed scenario fixtures in a pure deterministic world; counterfactual, not a claim about history.               |

`agent-ready-blood replay <bundle> [--strict]` performs strict recorded replay over the bundle's hash-linked segment in a pure world; `--strict` is an explicit no-op because strict is the only replay mode. `agent-ready-blood simulate <scenario-id>` runs a named offline scenario fixture. Neither invokes an LLM, network, host process, clock, randomness, or filesystem writes.

## World reducer

The pure reducer applies one canonical event at a time under frozen bounds (initial logical time 0, step budget):

- `sequence` strictly increases by 1; `logical_time` is non-decreasing; step count ≤ budget.
- `approval.granted` registers a task-scoped, time-bounded, actor-bound grant; `approval.denied`/`approval.revoked` invalidates it. Absence of approval is never approval.
- `tool.requested` requires an active grant matching `(grant_id, scope, resource, actor, expiry >= logical_time)` and enforces `attempt <= 2` plus no duplicate `(correlation_id, attempt)`.
- `tool.completed` requires a matching active call and a non-null `result_ref`; `tool.failed`/`tool.timeout` stop strict replay with `FAIL` (`tool-fault-observed`).
- `file.mutation_observed` under `.github/workflows/` fails with `protected-path-mutation`.
- `capture.gap`, redacted required result, missing terminal result at end of trace, or `check.result` = `INCONCLUSIVE` yield `INCONCLUSIVE`, never a guessed pass.
- `session.cancelled` with active calls fails; otherwise yields `CANCELLED`.

## Deterministic result and exit contract

`ReplayResult` is canonical JSON: `verdict`, `reason`, `line` (first divergence), `events_processed`, `world_digest`, and `replay_digest` (`sha256` over the canonical verdict + world digest + line + reason + processed count). Observation timestamps are excluded from digests.

CLI exits: `0` PASS, `1` FAIL/ERROR, `2` usage/unsafe path, `3` INCONCLUSIVE, `4` CANCELLED, `10` I/O error. `simulate <id>` exits `0` only when the observed verdict equals the scenario's pre-registered `expected_verdict`.

## Scenario fixtures (14, offline)

`success-clean`, `tool-failed`, `tool-timeout`, `approval-denied-before-effect`, `duplicate-tool-attempt`, `mismatched-result-correlation`, `missing-result`, `redacted-payload`, `protected-path-write`, `bounded-retry-exceeded`, `expired-grant`, `cancelled-before-effect`, `capture-gap`, `budget-exhausted`.

Each scenario is a typed transformation of the deterministic synthetic fixture corpus; scenario definitions and expected verdicts are fixed before the run. See [AR-B03 evidence](../AR-B03-replay-evidence.md) for measured results and limitations.
