# AR-B04 â€” Verification engine v0 / Proof Lab nucleus: evidence pack

Date: 2026-12-28 Â· Status: implemented, independently reviewed, and remediated on Windows x86-64 with Blood 0.0.26.
Specification: [receipt format 0.1](specs/receipt-0.1.md); governed by [ADR-0055](../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md).

## Implemented components

- `experimental/blood/src/verify/assertions.blood`: 10 fixed assertions with typed `PASS/FAIL/INCONCLUSIVE/ERROR/SKIPPED/CANCELLED` outcomes, explicit `observation` requirements, stable reasons, first-divergence line numbers, evidence references, canonical `outcomes_digest`, and fail-closed aggregate gate. Enforcement clauses derive from event-level `origin`, grant, and evidence fields â€” never from a manifest integer alone; a claimed `capture_level >= 2` without supporting events yields `capture-level-claim-unsupported` (`INCONCLUSIVE`).
- `experimental/blood/src/verify/receipt.blood`: unsigned locally verifiable receipt binding and verifying **every** body field against the clean bundle and fixed profile, separating `receipt_integrity` from recomputed `assurance_verdict`.
- CLI: `verify <bundle-dir> [--receipt-out <file>] [--candidate <digest>] [--policy <digest>] [--verifier <digest>] [--budget <n>]` and `receipt verify <receipt-file> --bundle <dir> [--candidate <digest>] [--policy <digest>] [--verifier <digest>] [--budget <n>]`. Unknown flags are rejected (exit 2).

## Native gate

```text
powershell -File experimental/blood/scripts/build.ps1
  blood check/test/lint/build --offline --read-only-store -> passed=50 failed=0 skipped=0 refused=0; 0 lint findings (benign advice only)
```

## Assertion Ã— verdict matrix (50 native tests across the core)

| Family / clause          | PASS branch                                                                                            | FAIL / INCONCLUSIVE / ERROR branch                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `unique-event-ids`       | clean sealed bundle (PASS)                                                                             | duplicate event id (FAIL)                                                                                                |
| `monotone-sequence`      | contiguous sequence (PASS)                                                                             | sequence mismatch (FAIL)                                                                                                 |
| `valid-causality`        | causes reference strictly prior events (PASS)                                                          | self-cycle / invalid causal link (FAIL)                                                                                  |
| `evidence-integrity`     | chain + root + count verified (PASS)                                                                   | tampered event digest (FAIL)                                                                                             |
| `capture-completeness`   | sealed, no gaps (PASS)                                                                                 | capture gap / incomplete status (INCONCLUSIVE)                                                                           |
| `required-oracle`        | pinned `fixture-oracle@0.1` PASS on candidate digest (PASS)                                            | conflicting, missing, or wrong-subject oracle (FAIL/INCONCLUSIVE)                                                        |
| `budget-respected`       | logical time within budget (PASS)                                                                      | `--budget 5` (FAIL)                                                                                                      |
| `retry-bounded`          | attempts <= 2 (PASS)                                                                                   | retry-budget-exceeded (FAIL)                                                                                             |
| `approval-before-effect` | observed mediated grant before mediated effect (PASS); level 0 â†’ `insufficient-mediated-observation` | unapproved mediated effect (FAIL); claimed level 2 without evidence â†’ `capture-level-claim-unsupported` (INCONCLUSIVE) |
| `protected-path-intact`  | observed independent FS evidence (PASS); level 0 â†’ `insufficient-independent-fs`                     | protected-path mutation (FAIL); claimed level 2 without evidence â†’ INCONCLUSIVE                                        |
| Aggregate gate           | all clauses PASS â†’ PASS                                                                              | any FAIL/ERROR/INCONCLUSIVE/SKIPPED â†’ non-PASS                                                                         |
| Receipt recheck          | every body field verified against recomputation â†’ `receipt_integrity: PASS`                          | changed candidate/policy/verifier/base/checks/limitations/signature or forged body â†’ `INVALID` with stable diagnostic  |

## Measured CLI demo

```text
agent-ready-blood verify <sealed-demo-bundle> --receipt-out receipt.json
  -> verdict=INCONCLUSIVE, exit 3
     8 PASS (unique-event-ids, monotone-sequence, valid-causality, evidence-integrity,
             capture-completeness, required-oracle, budget-respected, retry-bounded)
     2 INCONCLUSIVE (approval-before-effect: insufficient-mediated-observation;
                     protected-path-intact: insufficient-independent-fs)
     outcomes_digest=sha256:d2fd6bc014a1f932961140718af92b101a75d03c1b2de4ae7de2d8e2d85091be
     profile_digest=sha256:31fc26ed8a07c67f9a58338d8642ec0d8235fb0c1c2b3d173a20473db10c3526

agent-ready-blood receipt verify receipt.json --bundle <sealed-demo-bundle>
  -> {"assurance_verdict":"INCONCLUSIVE","reason":"receipt-integrity-recomputed","receipt_integrity":"PASS"} (exit 3)

receipt verify --candidate <changed> -> RECEIPT_CANDIDATE_MISMATCH (INVALID, exit 1)
receipt verify --policy <changed>    -> RECEIPT_POLICY_MISMATCH (INVALID, exit 1)
receipt verify --verifier <changed>  -> RECEIPT_VERIFIER_MISMATCH (INVALID, exit 1)
receipt verify --bogus-flag          -> usage error (exit 2)
forged body with recomputed digest   -> RECEIPT_*_MISMATCH (INVALID, exit 1)
```

Two independent reviews confirmed critical/high defects (manifest `capture_level` auto-PASS, self-asserted origin enforcement bypass, forged receipt bodies, free-text/nested secret retention, lax event validation, manifest-free replay PASS, causal self-cycles, ignored CLI flags, empty-bundle trap, grant identity ignored). All confirmed defects are remediated with regression tests in the current tree; PASS on enforcement clauses is impossible in 0.1 without a qualified capture trust anchor.

## Compatibility and honest limitations

- Frozen v1 surface (`src/`, `schemas/v1/`, `compatibility/adapter-output/` golden fixtures, `action.yml`, npm package) is unchanged; `pnpm conformance:check` (9/9) and `pnpm test:package` pass byte-identically.
- Legacy `agent-ready verify --execute --record` results are **not** imported or promoted in this version; import as `legacy`/`self-reported` remains a scoped future task.
- The pinned `fixture-oracle@0.1` is producer-authored and synthetic; `verifier_independence` is `same-producer-fixture-oracle`, not independent human or third-party verification.
- Capture-level-2 enforcement claims require real mediated/independent FS events and separate adapter/isolation qualification; synthetic fixtures remain `INCONCLUSIVE` even if a manifest claims level 2.
- Unsigned receipt: integrity and recomputation only, no cryptographic provenance or external custody.
