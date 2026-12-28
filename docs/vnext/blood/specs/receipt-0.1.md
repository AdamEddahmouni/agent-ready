# Assurance receipt `agent-ready.receipt/0.1` (draft, implementation-aligned)

Status: draft for AR-B04; governed by [ADR-0055](../../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md).

## Purpose and limits

An unsigned, locally verifiable integrity receipt binds a deterministic verdict to the exact session, candidate, base, policy, verifier, and acceptance profile. It is **not** a cryptographic signature, independent custody, or proof of arbitrary agent correctness. Assurance progression is profile-based (A0 documented trace, A1 integrity/structure, A2 replay/mediated policy, A3 independent pinned acceptance, A4 robustness/fault/model-check, A5 staging observation); this v0 receipt evidences A1 and partial A2 over capture-level-0 synthetic evidence.

## Fixed clause set (10 required clauses)

`unique-event-ids`, `monotone-sequence`, `valid-causality`, `evidence-integrity`, `capture-completeness`, `required-oracle`, `budget-respected`, `retry-bounded`, `approval-before-effect`, `protected-path-intact`.

Each outcome carries `id`, `verdict`, `reason`, `line`, `observation` (`trace_structure`, `bundle_integrity`, `independent_fixture_oracle`, `mediated`, `independent_fs`), and `evidence_ref`. Structural and integrity clauses are decidable from the bundle. Enforcement clauses require **both** event-level evidence (grant identity/scope/resource/actor/expiry matching a mediated `tool.requested`; `file.mutation_observed` with `evidence: independent_fs`) **and** a qualified capture trust anchor (`capture.trust_anchor == QUALIFIED_CAPTURE_AUTHORITY`). `QUALIFIED_CAPTURE_AUTHORITY` is empty in `0.1`: no trusted mediation or independent-FS boundary is implemented, so self-asserted `origin`/`evidence`/`capture_level` strings can never produce an enforcement PASS — they yield `INCONCLUSIVE` (`unqualified-capture-authority`). Structural violations (unapproved mediated effect, protected-path mutation) still report `FAIL`. `profile_digest` binds base, session_id, candidate, policy, verifier, budget, and required clauses.

Aggregate gate: `ERROR` > `FAIL` > `INCONCLUSIVE`/unauthorized `SKIPPED` > `PASS`. Any required non-passing clause prevents a passing overall verdict.

## Receipt body (canonical UTF-8 JSON, sorted keys)

Fields (canonical key order): `assurance_profile`, `base_digest`, `candidate_digest`, `checks`, `limitations`, `outcomes_digest`, `policy_digest`, `profile_digest`, `receipt_schema`, `session_digest`, `session_id`, `signature` (always `null` in 0.1), `verdict`, `verifier_digest`, `verifier_id`, `verifier_independence`.

The receipt wrapper is `{"body":<canonical body bytes>,"receipt_digest":"sha256:<hex>"}`, where `receipt_digest = sha256:<hex>` over the exact canonical body bytes. `verifier_independence` for this v0 fixture oracle is `same-producer-fixture-oracle`; no independent human or external verifier is claimed.

## Independent recheck

`agent-ready-blood receipt verify <receipt-file> --bundle <dir> [--candidate <digest>] [--policy <digest>] [--verifier <digest>] [--budget <n>]` verifies the body digest and canonical encoding, checks **every** body field against the clean bundle and fixed profile (including `checks`, `limitations`, `base_digest`, `profile_digest`, `signature`, `assurance_profile`, `receipt_schema`, `session_id`, `verifier_id`, `verifier_independence`), and recomputes outcomes and assurance verdict (`RECEIPT_*_MISMATCH`, `receipt-digest-mismatch`, `receipt-body-not-canonical`).

The output separates `receipt_integrity` (`PASS`/`INVALID`) from `assurance_verdict` (the recomputed assurance outcome). Exit `0` only when integrity passes **and** the recomputed assurance verdict is `PASS`; exit `3` when integrity passes but assurance is `INCONCLUSIVE`/`CANCELLED`; exit `1` on invalid receipt or `FAIL`/`ERROR`. A forged body or changed input is `INVALID`; no producer prose is trusted.

Legacy `agent-ready verify --execute --record` output may be imported only as `legacy`/`self-reported` evidence; it is never promoted to independent verification.
