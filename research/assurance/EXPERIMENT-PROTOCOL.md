# Agent-Ready Assurance: pre-registered offline experiment protocol (draft)

Status: frozen pre-registration for AR-B09 (frozen before evaluation); offline H1/H2/H3 metrics are reported in [offline-evaluation-report.json](offline-evaluation-report.json), while live-comparator and fresh-agent claims remain `NOT_EVALUATED`. Separate from `research/phase1-benchmark/` (repository discovery protocol).

> Define intent. Bound authority. Record reality. Reproduce failures. Verify independently.

## Research questions (roadmap §17, early priorities)

- **RQ1:** How much structured capture, at each observation boundary, is sufficient to reproduce real agent failures offline, and what is the minimum useful artifact vs storage/privacy cost?
- **RQ2:** Which deterministic trajectory properties predict actual accepted change correctness beyond instruction adherence or test counts?
- **RQ4:** Does fault injection on simulated tools and scheduler improve detection of recovery/cancellation/idempotency defects versus text-based quality review?

## Frozen offline materials (available now)

- Corpus: `compatibility/assurance/v0/` (canonical event vector, sealed demo bundle, expected receipt/verdicts).
- Synthetic scenario set: 14 typed offline scenarios in `experimental/blood/src/replay/scenarios.blood`.
- Typed fault schedule: 11 `FaultKind` variants in `experimental/blood/src/robustness/properties.blood`.
- Seeded properties: canonical idempotence, redaction canary, seeded fault determinism (1,000 seeds/family measured in AR-B05).
- Bounded finite protocol model (16 states, 59 edges, depth 8, proven under bounds; mutant detected).

## Pre-registered hypotheses and primary outcomes

| ID  | Hypothesis                                                                                                                        | Primary outcome                                                                                                                                 | Null / falsification condition                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| H1  | Strict replay with hash-linked canonical events determines first consequential divergence without re-executing live side effects. | Fraction of frozen scenarios with deterministic identical `replay_digest` across ≥20 independent processes; false-pass count on planted faults. | Any non-deterministic digest or any planted consequential fault yielding PASS. |
| H2  | Capture-gated assertions prevent synthetic/self-reported evidence from passing enforcement checks.                                | Rate of `INCONCLUSIVE` on capture-level-0 enforcement clauses under missing/redacted/gapped evidence.                                           | Any required enforcement clause reporting PASS at capture level 0.             |
| H3  | Typed fault campaigns detect recovery/cancellation/idempotency defects missed by instruction-only baselines (once qualified).     | Detection recall and false acceptance rate against labeled held-out tasks.                                                                      | No recall improvement over baseline; confidence interval includes zero.        |

## Controls and comparators

- Baseline A: instruction-only contract check (existing `agent-ready validate` / `generate --check`).
- Baseline B: recorder-only structural/integrity summary without replay or policy assertions.
- Treatment C: strict replay + capture-gated assertions + unsigned recheckable receipt.
- No live model or agent runs are included in the offline protocol. Fresh-agent campaigns (AR-B09) require separate authorization, pre-registered task/base/tool/budget pins, blind acceptance tests, paired repeats, cost/budget review, and sanitized datasets.

## Exclusions and validity limits

- Synthetic capture-level-0 evidence cannot establish real agent reliability, enforcement, or independence; no equivalence to mediated/isolated live capture is claimed.
- Model proof covers a bounded abstract protocol, not arbitrary LLM behavior or the full reducer implementation.
- Single host (Windows x86-64, Blood 0.0.26, LLVM 23.1.7); cross-host replication is required before general claims.
- Held-out task set, human-acceptance protocol, and live adapter coverage are not yet defined; AR-B09 must freeze them before running treatment comparisons.

## Reporting standard

Publish raw seeds, manifests, expected digests, commands, exact toolchain/host versions, denominators (including infrastructure failures), confidence intervals where meaningful, negative results, and explicit unverified dimensions. Never claim agent correctness from synthetic toy suites alone.
