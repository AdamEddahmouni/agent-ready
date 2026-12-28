# ADR-0057: File-backed recorder journal, redaction before persistence, and capability widening

## Status

Proposed (AR-B02; implements [ADR-0055](0055-assurance-format-versioning-and-canonical-integrity.md) storage rules)

## Context

[ADR-0054](0054-blood-native-experimental-assurance-core.md) and [ADR-0056](0056-blood-toolchain-pin-and-capability-qualification.md) started the native core with `caps: [.Stdio, .Env]` so the AR-B01 vertical slice had a compile-time guarantee of no host filesystem, network, process, clock, or randomness access. AR-B02 requires a durable, inspectable, content-addressed flight recorder bundle, which cannot be built with stdin/stdout alone.

[ADR-0043](0043-core-posture-and-integration-quarantine.md) permanently forbids network, LLM, and credential/API-key access in the deterministic core. The recorder must collect metadata-first evidence without persisting raw secrets, must report incomplete or invalid evidence rather than guessing, and must not claim that a local hash chain provides tamper-proof immutability or enforcement.

## Decision

- Widen the experimental native package's compile-time capabilities from `[.Stdio, .Env]` to `[.Stdio, .Env, .Fs]` only. `.Net`, `.Process`, `.Db`, `.Random`, `.Clock`, `.Tty`, and `.Scheduler` remain ungranted. `.Fs` is injected via `std.sys.Fs`, with `std.sys.MemFs` used in tests and host FS used only by CLI commands that take an explicit output/root path.
- Store a bundle as `manifest.json`, `events/000001.ndjson` (≤ 10,000 lines per segment), content-addressed `blobs/sha256/<hex>`, and a `README.md` reproduction note. No compression, symbolic links, or arbitrary archive extraction in `0.1`.
- Each event line is `<event_digest> <chain_digest> <canonical_event_json>`:
  - `event_digest = sha256:<hex>` over canonical envelope UTF-8 bytes.
  - `chain_digest = sha256:<prev_chain>:<event_digest>` over UTF-8 bytes, with genesis `0000…0000` (64 zeros).
  - The manifest records the final `root_digest`, event count, segment name, artifact inventory, coverage, redaction profile, and explicit limitations. An independent inspector recomputes every digest and the chain from the segment.
- Apply redaction **before** persistence: canonicalize the normalized event, then filter its payload to a fixed allowlist of metadata field names per event kind. Unknown/free-text fields (including command arguments, environment values, and raw file contents) are dropped, never written to raw intermediate files, blobs, manifest, or reports. The `redaction` envelope field records `metadata-only` and resulting replay limitations. Deny path traversal (`..`, absolute escape, unknown blob paths) at import and inspect.
- Write the manifest with `std.sys.Fs.write_atomic`; an absent or stale manifest after segment writes is reported as `incomplete`, never as sealed. A truncated tail, duplicate/out-of-order event, missing blob, bad checksum, or unsupported schema is `invalid` or explicitly `incomplete` with the first divergent line — never `PASS`.
- A local hash chain detects accidental corruption and some edits conditional on a trusted manifest; it is **not** tamper-proof against an attacker who can rewrite the entire local bundle. No signing, independent custody, or enforcement claims are made in this version.
- Capture level of the generic fixture producer is `0` (synthetic/imported demo) and live adapters remain quarantined behind separate ADRs.

## Alternatives

1. **Keep `.Fs` ungranted and stream bundles to stdout only.** Rejected: cannot satisfy sealed bundle reload, CAS, or crash-recovery requirements.
2. **Grant broad host capabilities or use a database.** Rejected: ADR-0043 and ADR-0055; NDJSON + file CAS is inspectable, language-neutral, and testable with `MemFs`.
3. **Persist raw payloads and redact on export.** Rejected: violates before-persistence redaction and risks secret retention in raw intermediate files and crash tails.

## Consequences

- The native core can now write bounded local bundles while remaining offline and free of network, LLM, process, clock, and randomness capabilities.
- Every recorder test must assert that synthetic secret canaries never appear in persisted files, segment lines, blobs, manifest, or exported reports.
- Capability widening is recorded in `doctor` output and the capability matrix; CI dependency/direction checks must confirm no network-capable dependency is introduced.
- Durability semantics are bounded by host FS behavior: atomic manifest write prevents partial manifests, but segment crash truncation must be surfaced as incomplete.

## Reconsideration trigger

Revisit before adding live agent adapters or enforcement claims (separate ADR and OS isolation qualification), before adding cryptographic signing or external attestation, or if benchmarks justify a different journal/index layout.
