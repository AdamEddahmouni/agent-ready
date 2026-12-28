# Assurance receipt `agent-ready.receipt/0.1` (draft, implementation-aligned)

Status: draft for AR-B04; governed by [ADR-0055](../../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md).

## Purpose and limits

An unsigned, locally verifiable integrity receipt binds a deterministic verdict to the exact session, candidate, base, policy, verifier, and acceptance profile. It is **not** a cryptographic signature, independent custody, or proof of arbitrary agent correctness. Assurance progression is profile-based (A0 documented trace, A1 integrity/structure, A2 replay/mediated policy, A3 independent pinned acceptance, A4 robustness/fault/model-check, A5 staging observation); this v0 receipt evidences A1 and partial A2 over capture-level-0 synthetic evidence.

## Fixed clause set (10 required clauses)

`unique-event-ids`, `monotone-sequence`, `valid-causality`, `evidence-integrity`, `capture-completeness`, `required-oracle`, `budget-respected`, `retry-bounded`, `approval-before-effect`, `protected-path-intact`.

Each outcome carries `id`, `verdict`, `reason`, `line`, `observation` (`trace_structure`, `bundle_integrity`, `independent_fixture_oracle`, `mediated`, `independent_fs`), and `evidence_ref`. Structural and integrity clauses are decidable from the bundle. Enforcement clauses require capture level ≥ 2 (mediated or independent filesystem observation) and yield `INCONCLUSIVE` with `insufficient-capture-level-0` on synthetic fixtures — absence of observation is never a pass.

Aggregate gate: `ERROR` > `FAIL` > `INCONCLUSIVE`/unauthorized `SKIPPED` > `PASS`. Any required non-passing clause prevents a passing overall verdict.

## Receipt body (canonical UTF-8 JSON, sorted keys)

Fields: `assurance_profile`, `base_digest`, `candidate_digest`, `checks`, `limitations`, `outcomes_digest`, `policy_digest`, `profile_digest`, `receipt_schema`, `session_digest`, `session_id`, `signature` (always `null` in 0.1), `verifier_digest`, `verifier_id`, `verifier_independence`, `verdict`.

The receipt wrapper is `{"receipt_digest":"sha256:<hex>","body":<canonical body bytes>}`, where `receipt_digest = sha256:<hex>` over the exact canonical body bytes. `verifier_independence` for this v0 fixture oracle is `same-producer-fixture-oracle`; no independent human or external verifier is claimed.

## Independent recheck

`agent-ready-blood receipt verify <receipt-file> --bundle <dir> [--candidate <digest>] [--policy <digest>] [--budget <n>]` recomputes the body digest, checks all bound digests (`RECEIPT_CANDIDATE_MISMATCH`, `RECEIPT_POLICY_MISMATCH`, `RECEIPT_VERIFIER_MISMATCH`), and recomputes the assertion outcomes and verdict from the clean bundle (`RECEIPT_OUTCOMES_MISMATCH`, `RECEIPT_VERDICT_MISMATCH`, `RECEIPT_SESSION_MISMATCH`). A forged body or changed input is `INVALID`; no producer prose is trusted.

Legacy `agent-ready verify --execute --record` output may be imported only as `legacy`/`self-reported` evidence; it is never promoted to independent verification.
