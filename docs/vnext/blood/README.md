# Agent-Ready Blood-native assurance workstream

Experimental, local-first, offline core for agent flight recording, deterministic replay, and independent verification. Proposed by the [Blood Master Roadmap](AGENT-READY-BLOOD-MASTER-ROADMAP.md); governed by [ADR-0054](../../decisions/0054-blood-native-experimental-assurance-core.md), [ADR-0055](../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md), and [ADR-0056](../../decisions/0056-blood-toolchain-pin-and-capability-qualification.md), under the permanent constraints of [ADR-0042](../../decisions/0042-v1-freeze-and-parallel-vnext-surface.md) and [ADR-0043](../../decisions/0043-core-posture-and-integration-quarantine.md).

**Status:** AR-B00 through AR-B06 qualification complete (B06 publication requires manual approval). The stable `agent-ready` CLI, v1 schema, diagnostic registry, action, and npm package are unchanged.

## Documents

- [AR-B00 baseline evidence](AR-B00-baseline-evidence.md) — exact repository state, quality-gate outputs, pins, protection policy, and observed documentation drift.
- [AR-B01 capability matrix](AR-B01-capability-matrix.md) — Blood 0.0.26 runnable probes, native TCB, and honest `verified`/`experimental`/`gap`/`unsupported` states.
- [Event format `agent-ready.event/0.1`](specs/event-0.1.md) — draft versioned envelope, canonical encoding, bounds, and initial event kinds.
- [Workstream register](workstream-register.md) — dependency-aware milestones, work packages, decision/risk registers, and upstream blocker ledger.
- [ADR-0054](../../decisions/0054-blood-native-experimental-assurance-core.md) — contained Blood-native experimental core, separate binary, v1 freeze.
- [ADR-0055](../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md) — versioned language-independent formats, canonical JSON/NDJSON + CAS, unsigned local integrity.
- [ADR-0056](../../decisions/0056-blood-toolchain-pin-and-capability-qualification.md) — toolchain pins and runnable capability probes.
- [ADR-0057](../../decisions/0057-recorder-storage-capability-and-privacy-boundary.md) — file-backed recorder journal, before-persistence redaction, and FS capability widening.
- [AR-B02 recorder evidence](AR-B02-recorder-evidence.md) — deterministic sealed bundle, fault matrix, secret canary, and 100k-event stress measurements.
- [Bundle format `agent-ready.bundle/0.1`](specs/bundle-0.1.md) — hash-linked NDJSON segment, CAS blobs, manifest, and inspector verdicts.
- [AR-B03 replay evidence](AR-B03-replay-evidence.md) — 14 offline scenario fixtures, 20/20 process determinism, first-divergence stopping.
- [Scenario and strict replay `agent-ready.replay/0.1`](specs/scenario-0.1.md) — pure reducer, result digests, and mode taxonomy.
- [AR-B04 verification evidence](AR-B04-verification-evidence.md) — 10-clause capture-gated assertion matrix and receipt recomputation.
- [Assurance receipt `agent-ready.receipt/0.1`](specs/receipt-0.1.md) — unsigned locally verifiable integrity receipt.
- [AR-B05 robustness evidence](AR-B05-robustness-evidence.md) — 3,000 seeded cases, 1,100 fault campaign cases, and bounded finite model checking.
- [AR-B06 release qualification](../../../experimental/blood/RELEASE-QUALIFICATION.md) — pins, clean-room reproduction, compatibility corpus, and limitations.
- [AR-B06 diff/session compare evidence](AR-B06-diff-compare-evidence.md) — deterministic bundle divergence, verdict, and receipt-digest reporting.

## Boundaries

- **Frozen v1:** `src/`, `schemas/v1/`, v1 commands, diagnostics, exit codes, golden fixtures, `action.yml`, `package.json` runtime dependencies.
- **Experimental subtree:** `experimental/blood/` (native package and tests) and this `docs/vnext/blood/` directory.
- **Offline core:** no network, no LLM, no API keys or ambient credentials; integrations are quarantined with one-way dependencies and require their own ADRs.
- **Honest claims:** capture completeness, evidence integrity, enforcement, assurance level, and outcome correctness are reported separately; `INCONCLUSIVE` is never a pass.
