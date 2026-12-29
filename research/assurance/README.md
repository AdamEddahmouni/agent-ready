# Agent-Ready Assurance research artifacts

- [EXPERIMENT-PROTOCOL.md](EXPERIMENT-PROTOCOL.md) — pre-registered offline hypotheses, comparators, exclusions, and reporting standard (no results claimed).
- [frozen-offline-corpus-v0.json](frozen-offline-corpus-v0.json) — measured, frozen offline evaluation dataset generated from the remediated Blood-native core: 14 scenario verdicts with canonical `world_digest`/`replay_digest`, sealed bundle probe results, 11-kind fault campaign summary, and bounded model-check results (safe vs planted mutant).
- [evaluate-offline.ts](evaluate-offline.ts) — AR-B09 offline evaluator computing pre-registered H1/H2/H3 metrics, Wilson 95% bounds with explicit denominators, mutation-sensitive falsification, negative results, and `NOT_EVALUATED` status for live/human comparators.
- [offline-evaluation-report.json](offline-evaluation-report.json) — generated report checked byte-exact in CI via `pnpm eval:assurance:offline -- --check`.
- Independent TypeScript conformance shim: `scripts/assurance/tsShim.ts` + `scripts/check-assurance-conformance-ts.ts` (`pnpm conformance:assurance:ts`), verifying canonical vector, hash-linked chain, CAS blobs, and receipt integrity without importing Blood internals.

## Provenance and reproduction

Pins, host, corpus manifest SHA-256, and exact reproduction commands are embedded in `provenance` inside the JSON. Regenerate by building the native core (`powershell -File experimental/blood/scripts/build.ps1`) and running the listed commands under `experimental/blood/dist/agent-ready-blood.exe`.

## Validity limits

Synthetic capture-level-0 fixtures only; no live agent/model outcomes, no cross-host claim, and no reliability score. This dataset is for offline comparator evaluation (RQ1/RQ2/RQ4) and regression detection, not for claiming real-world agent correctness. H3 live-comparator and fresh-agent claims remain `NOT_EVALUATED` pending D08 authorization and a held-out task set.
