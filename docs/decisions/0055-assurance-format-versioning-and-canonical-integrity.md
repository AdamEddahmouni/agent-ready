# ADR-0055: Versioned language-independent assurance formats with canonical JSON integrity

## Status

Proposed (AR-B00; roadmap decisions D05/D06)

## Context

The roadmap's recorder, replay, verifier, and receipt components must exchange events, artifacts, scenarios, and results across implementations and across process boundaries. The existing `agent-ready.yaml` v1 contract is frozen by [ADR-0042](0042-v1-freeze-and-parallel-vnext-surface.md) and must not carry flight-recorder or assurance fields. The existing `agent-ready verify --execute --record` evidence file is a single-run local artifact of self-reported verification, not an independent proof of agent behavior.

Requirements that constrain the format choice:

- Canonical byte identity for events and payload digests, independent of key insertion order, language, or platform newline conventions.
- Bounded parsing: explicit limits on message size, nesting depth, field lengths, and artifact counts; rejection of duplicate keys and ambiguous numbers.
- Separation of canonical envelope digest from content-addressed raw payload blob digest.
- Explicit distinction between observed time and logical time, recorder append sequence and causal order, origin/capture level, redaction, and coverage gaps.
- Integrity without claiming tamper-proof immutability: a local hash chain is conditional on a trusted head and does not establish authenticity against an attacker who can rewrite the whole journal.
- Interoperability with other implementations and with established standards (JSON Schema, in-toto/SLSA) rather than inventing new cryptography.

## Alternatives

1. **Extend `agent-ready.yaml` v1 with recorder fields.** Rejected: violates ADR-0042 and mixes stable contract semantics with experimental assurance data.
2. **Binary format or embedded database as the primary journal.** Rejected for the first release: canonical JSON/NDJSON plus a file content-addressable store is inspectable, language-neutral, and testable; an index, if added later, is rebuildable and never authoritative.
3. **Signed cryptographic provenance from day one using Blood's built-in crypto.** Rejected: upstream crypto is unaudited and pre-alpha; signing requires audited tooling, reviewed key custody, and a separate security ADR.
4. **Versioned canonical UTF-8 JSON/NDJSON + file CAS with unsigned locally verifiable integrity.** Selected.

## Decision

- Define independently versioned namespaces (starting at `agent-ready.event/0.1`, `agent-ready.bundle/0.1`, `agent-ready.scenario/0.1`, `agent-ready.receipt/0.1`) under `docs/vnext/blood/specs/` and versioned schemas under `experimental/blood/specs/`. None alter `schemas/v1/`.
- Use canonical UTF-8 JSON with deterministic object key ordering, bounded integers without ambiguity, rejection of duplicate object keys, and explicit length/depth limits. Canonical envelope bytes are hashed for event identity; raw allowed payloads are stored separately in a `blobs/<algorithm>/<digest>` CAS and referenced by content digest.
- Use NDJSON segments for the append-only logical journal, with a hash-linked segment tail and a sealed session manifest carrying event count, final digest, artifact inventory, coverage, redaction profile, adapter capabilities, contract/policy digests, and run status. A discarded index may be rebuilt from the journal; it never contributes to integrity.
- Record `sequence` (recorder append order), `source_sequence`, `logical_time`, optional `observed_time`, `causes`, `correlation_id`, `origin`, and `redaction` as distinct fields. Wall-clock order is never causal order.
- Initial receipts are unsigned but locally verifiable: they bind exact session/candidate/base/policy/verifier digests, adapter coverage and gaps, assertion outcomes, replay mode and bounds, and explicit trust limitations. Recomputation from a clean bundle must reproduce the verdict; a re-signed or resealed receipt never silently changes a result.
- Legacy `agent-ready verify --execute --record` output may be imported only as `legacy`/`self-reported` evidence with explicit provenance and limitations; it is never promoted to independent verification.
- Assurance outcomes are typed `PASS`, `FAIL`, `INCONCLUSIVE`, `ERROR`, `SKIPPED`, `CANCELLED`. A required `INCONCLUSIVE`, unauthorized `SKIPPED`, `FAIL`, or invalid evidence can never yield a passing overall gate. Capture integrity, coverage, enforcement, assurance level, and outcome correctness remain separate dimensions with no opaque trust score.

## Consequences

- Cross-language implementations can share byte-exact canonical vectors and conformance bundles without importing internal modules.
- A holder of the local bundle can verify internal consistency and recompute deterministic verdicts, but cannot claim third-party authenticity or tamper-resistance without independent custody or signatures.
- Canonicalization rules must be fixed before the first published fixture corpus because changing them invalidates golden digests.
- Secret handling must be designed into ingestion before persistence: metadata-first capture, redaction before writing, payload allowlists, and synthetic secret-canary tests on all output paths.

## Reconsideration trigger

Revisit before publishing a stable `1.0` assurance format, before adding cryptographic signatures or external attestation, or if benchmarks justify a binary encoding or database index. Any such change requires a new ADR and a version bump with migration/conformance evidence.
