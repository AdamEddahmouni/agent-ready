# AR-B05 — Property tests, fault campaigns, and bounded model checking: evidence pack

Date: 2026-12-28 · Status: implemented and measured on Windows x86-64 with Blood 0.0.26; PR pending review.

## Implemented components

- `experimental/blood/src/robustness/properties.blood`: 11 typed `FaultKind` variants, deterministic `apply_fault` transformations, `fault_budget`, and bounded `campaign(seeds)` counting `total`, `failed`, `inconclusive`, `cancelled`, `false_passes`, and first counterexample.
- `experimental/blood/src/robustness/model.blood`: finite grant/effect/budget protocol model (`ProtocolState`, `ProtocolAct`, `ProtocolModel`) explored with pinned `pkg/verify`, plus canonical `model_report`.
- `experimental/blood/src/robustness/properties_tests.blood` and `model_tests.blood`: seeded property tests, fault-campaign invariant, seeded fault-selection determinism, safe model proof, planted-mutant detection with `verify.assert_all_break`, and explicit `Bounded` check.
- CLI: `test --campaign [--seeds <n>]` and `model-check [--max-states <n>] [--max-depth <n>] [--mutant]`.

## Native gate

```text
powershell -File experimental/blood/scripts/build.ps1
  blood check/test/lint/build --offline --read-only-store -> passed=43 failed=0 skipped=0 refused=0; 0 lint findings (benign advice only)
```

## Seeded property runs (≥1,000 deterministic seeds)

Command: `blood test --offline --read-only-store --seeds 0:1000 -k '<3 seeded test names>'`

| Seeded test family                         |                Seeds |        Accepted seed cases | Internal property trials (15 trials/seed) |     Duration |
| ------------------------------------------ | -------------------: | -------------------------: | ----------------------------------------: | -----------: |
| canonical encoding idempotence             |                1,000 |               1,000 passed |                                    15,000 |     included |
| redaction strips arbitrary secret canaries |                1,000 |               1,000 passed |                                    15,000 |     included |
| seeded fault selection replay determinism  |                1,000 |               1,000 passed |                                         — |     included |
| **Total**                                  | **3,000 seed cases** | **3,000 passed, 0 failed** |                                **30,000** | **4,376 ms** |

Earlier AR-B01/A-B03 seeded tests also pass with `--seeds 0:1000`; no failing seed was hidden or skipped.

## Fault campaign

```text
agent-ready-blood test --campaign --seeds 100
  -> {"campaign":"fault-schedule-v0","cancelled":0,"counterexample":"","failed":700,
      "inconclusive":300,"seeds":100,"total":1100,"false_passes":0} (exit 0, 65 ms)
```

11 fault kinds × 100 repetitions = 1,100 deterministic cases: 700 FAIL (consequential violation detected), 300 INCONCLUSIVE (`DroppedResult`, `RedactedResult`, `CaptureGap` — missing/redacted evidence never guessed), 0 false passes, 0 false clean failures. Two structural mutation faults (`OrderSwap`, `DuplicateAttempt`) are rejected by the strict segment parser before replay; all other faults stop at first divergence or yield INCONCLUSIVE.

## Bounded finite model checking (`pkg/verify`)

| Model / bounds                                                                            | Verdict                         | Explored states | Edges | Depth |
| ----------------------------------------------------------------------------------------- | ------------------------------- | --------------: | ----: | ----: |
| safe `ProtocolModel { max_budget: 2, allow_unsafe: false }`, bounds 512 states / 16 depth | `PROVED`                        |              16 |    59 |     8 |
| mutant `allow_unsafe: true`, same bounds                                                  | `VIOLATED` (`op: protocol`)     |               — |     — |     — |
| safe model with tight bound 4 states / 8 depth                                            | `BOUNDED` (not a proof; exit 3) |               4 |     — |     — |

Mutation gate: `verify.assert_all_break([verify.breaks("planted_unsafe_grant", mutant_proof, op: .Some("protocol"), kind: .Some(.Custom("grant-violation")))])` passes, demonstrating the model and checker detect the planted unsafe-grant transition.

The model bounds 1 effect at a time, ≤2 grants, and a step budget of 2 over 8 action kinds. It does **not** prove arbitrary LLM behavior, the full implementation, or unbounded concurrency; transition conformance between the abstract model and concrete reducer over the full state space remains future work.

## Reproducible counterexample replay

`blood test --offline --replay 'bt1_88_agent_ready_blood.robustness.seeded fault selection yields deterministic replay verdicts_4' --engine native` reproduces a recorded seeded counterexample deterministically from its `bt1_` token (usable in regression corpora without the original model).

## Honest limitations

- Single host (Windows x86-64, Blood 0.0.26, LLVM 23.1.7); no cross-compiler or cross-OS reproducibility claim yet.
- Fault campaign uses typed transformations of one synthetic fixture; broader combinatorial campaigns and minimized-shrinking corpora remain AR-B05 extension/AR-B09 scope.
- Finite model proof is bounded and abstract; no liveness fairness proof, no exhaustive 3-actor exploration, and no implementation transition-conformance proof yet.
