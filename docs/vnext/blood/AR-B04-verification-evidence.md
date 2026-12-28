# AR-B04 — Verification engine v0 / Proof Lab nucleus: evidence pack

Date: 2026-12-28 · Status: implemented and measured on Windows x86-64 with Blood 0.0.26; PR pending review.
Specification: [receipt format 0.1](specs/receipt-0.1.md); governed by [ADR-0055](../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md).

## Implemented components

- `experimental/blood/src/verify/assertions.blood`: 10 fixed assertions with typed `PASS/FAIL/INCONCLUSIVE/ERROR/SKIPPED/CANCELLED` outcomes, explicit `observation` requirements, stable reasons, first-divergence line numbers, evidence references, canonical `outcomes_digest`, and fail-closed aggregate gate.
- `experimental/blood/src/verify/receipt.blood`: unsigned locally verifiable receipt binding base/candidate/policy/verifier/profile/session/outcomes digests; independent recomputation from a clean bundle.
- CLI: `verify <bundle-dir> [--receipt-out <file>] [--candidate <digest>] [--policy <digest>] [--budget <n>]` and `receipt verify <receipt-file> --bundle <dir> [...]`. Exit codes: `0` PASS, `1` FAIL/ERROR, `3` INCONCLUSIVE, `2` usage, `10` I/O error.

## Native gate

```text
powershell -File experimental/blood/scripts/build.ps1
  blood check/test/lint/build --offline --read-only-store -> passed=36 failed=0 skipped=0 refused=0; 0 lint findings (benign advice only)
```

## Assertion × verdict matrix (36 native tests)

| Family / clause          | PASS branch                                                                       | FAIL / INCONCLUSIVE / ERROR branch                                                |
| ------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `unique-event-ids`       | clean sealed bundle (PASS)                                                        | duplicate event id (FAIL)                                                         |
| `monotone-sequence`      | contiguous sequence (PASS)                                                        | replay sequence mismatch (FAIL)                                                   |
| `valid-causality`        | causes reference prior events (PASS)                                              | invalid causal link (FAIL, covered by replay tests)                               |
| `evidence-integrity`     | chain + root + count verified (PASS)                                              | tampered event digest (FAIL)                                                      |
| `capture-completeness`   | sealed, no gaps (PASS)                                                            | capture gap / incomplete status (INCONCLUSIVE)                                    |
| `required-oracle`        | pinned `fixture-oracle@0.1` PASS on candidate digest (PASS)                       | wrong/missing subject verifier (INCONCLUSIVE)                                     |
| `budget-respected`       | logical time within budget (PASS)                                                 | `--budget 5` (FAIL)                                                               |
| `retry-bounded`          | attempts ≤ 2 (PASS)                                                               | replay retry-budget-exceeded (FAIL)                                               |
| `approval-before-effect` | requires capture level ≥ 2; level 0 → INCONCLUSIVE `insufficient-capture-level-0` | never falsely passed on synthetic fixture                                         |
| `protected-path-intact`  | requires independent FS observation; level 0 → INCONCLUSIVE                       | never falsely passed on synthetic fixture                                         |
| Aggregate gate           | all clauses PASS → PASS                                                           | any FAIL/ERROR/INCONCLUSIVE/SKIPPED → non-PASS                                    |
| Receipt recheck          | clean recomputation → PASS                                                        | changed candidate/policy/verifier or forged body → INVALID with stable diagnostic |

## Measured CLI demo

```text
agent-ready-blood verify <sealed-demo-bundle> --receipt-out receipt.json
  -> verdict=INCONCLUSIVE, exit 3
     8 PASS (unique-event-ids, monotone-sequence, valid-causality, evidence-integrity,
             capture-completeness, required-oracle, budget-respected, retry-bounded)
     2 INCONCLUSIVE (approval-before-effect, protected-path-intact: insufficient-capture-level-0)
     outcomes_digest=sha256:38102f493ecd6d30a5e9f9f5ecc8552f2a4d094936ecc76d0e6670fd4400e765
     session_digest=sha256:bb3de69a7fd142d47c2ce72deccae30246a2a371e09973e8f34b28b3e3ab29fc

agent-ready-blood receipt verify receipt.json --bundle <sealed-demo-bundle>
  -> {"verdict":"PASS","reason":"recomputed-from-clean-bundle","outcomes_digest":"sha256:38102f49..."} (exit 0)

receipt verify --candidate <changed> -> {"verdict":"INVALID","reason":"RECEIPT_CANDIDATE_MISMATCH"} (exit 1)
receipt verify --policy <changed>    -> {"verdict":"INVALID","reason":"RECEIPT_POLICY_MISMATCH"} (exit 1)
receipt verify --verifier <changed>  -> {"verdict":"INVALID","reason":"RECEIPT_VERIFIER_MISMATCH"} (exit 1)
forged body verdict PASS             -> {"verdict":"INVALID","reason":"receipt-digest-mismatch"} (exit 1)
```

## Compatibility and honest limitations

- Frozen v1 surface (`src/`, `schemas/v1/`, `compatibility/adapter-output/` golden fixtures, `action.yml`, npm package) is unchanged; `pnpm conformance:check` (9/9) and `pnpm test:package` pass byte-identically.
- Legacy `agent-ready verify --execute --record` results are **not** imported or promoted in this version; import as `legacy`/`self-reported` remains a scoped future task.
- The pinned `fixture-oracle@0.1` is producer-authored and synthetic; `verifier_independence` is `same-producer-fixture-oracle`, not independent human or third-party verification.
- Capture-level-2 enforcement claims are deliberately not enabled; no mediated adapter or OS isolation qualification exists yet.
- Unsigned receipt: integrity and recomputation only, no cryptographic provenance or external custody.
