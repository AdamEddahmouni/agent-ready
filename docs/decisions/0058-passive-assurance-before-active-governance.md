# ADR-0058: Passive assurance and finite-state modeling before active evolution governance

## Status

Proposed (roadmap D13; reconciles [RFC-0001](../vnext/RFC-0001-autonomous-software-evolution.md) phase ordering with AR-B00⬦B06)

## Context

[RFC-0001](../vnext/RFC-0001-autonomous-software-evolution.md) sequences vNext research so that each governance capability is justified by evidence from the preceding phase. [ADR-0041](0041-vnext-autonomous-software-evolution.md) establishes that proposal authority is not certification authority, and [ADR-0043](0043-core-posture-and-integration-quarantine.md) requires a permanently offline, no-network, no-LLM deterministic core.

The [Blood Master Roadmap](../vnext/blood/AGENT-READY-BLOOD-MASTER-ROADMAP.md) recommends early passive recording, strict replay, bounded finite-state modeling, and capture-gated receipts before constructing active Change Transactions, capability grants, or a Constitution. On its face this could appear to reorder RFC-0001: why build assurance machinery before active governance exists?

Evidence from AR-B00⬦B06 shows the two tracks are separable:

- A passive synthetic fixture recorder, strict replay reducer, capture-gated assertion evaluator, unsigned integrity receipt, seeded property/fault campaigns, and bounded `pkg/verify` model were implemented and verified with zero live agents, zero governance authority, and zero network/model calls (43 native tests, 3,000 seeded cases, 1,100 campaign cases, 16-state proven bounded model).
- Verification outcomes are honest about limits: capture-level-0 enforcement clauses are `INCONCLUSIVE`, receipts are unsigned, and no mediation or isolation is claimed.
- No transaction, constitution, capability enforcement, deployment, or external repository modification was introduced.

## Decision

Passive observation, deterministic replay, finite-state modeling, and evidence receipts are **measurement instruments**, not active governance. They may precede active evolution phases provided that:

1. They operate in the offline deterministic core (ADR-0043) with no authority to propose, approve, merge, push, deploy, or modify external repositories.
2. They never convert synthetic fixture or self-reported results into independent assurance claims; capture level, enforcement status, verifier independence, and outcome dimensions stay separate.
3. They produce falsifiable evidence about whether structured capture and replay improve failure diagnosis before the project invests in active Change Transactions, Constitution, or capability grants.
4. Active governance phases remain gated by their own research questions and ADRs; nothing in AR-B00⬦B06 authorizes live adapter mediation, OS isolation claims, or autonomous change execution.

This clarifies, rather than supersedes, RFC-0001: early passive measurement reduces the risk of building an empowered control plane on unmeasured assumptions.

## Alternatives

1. **Defer all recorder/replay/model work until Change Transactions exist.** Rejected: transaction and policy quality cannot be evaluated without an independent evidence substrate and reproducible failure corpus.
2. **Build active capability enforcement alongside the recorder.** Rejected: would require OS isolation qualification and adapter ADRs before the evidence value is demonstrated, and risks false enforcement claims.

## Consequences

- AR-B00⬦B06 are consistent with RFC-0001's research-gated ordering while delivering a usable offline preview earlier.
- Acceptance of D13 still requires explicit maintainer confirmation; this ADR is `Proposed`, not `Accepted`.
- Any move from passive/capture-level-0 evidence to enforcement claims requires a separate ADR, OS isolation qualification, per-adapter capability review, and independent security review.

## Reconsideration trigger

Revisit when a qualified live adapter exists, when the Phase 1 benchmark result (issue #62) is published, or before starting AR-B10 (Change Transaction MVP) or AR-B11 (Policy/Constitution).
