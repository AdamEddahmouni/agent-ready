# Event format `agent-ready.event/0.1` (draft, implementation-aligned)

Status: draft for AR-B02; governed by [ADR-0055](../../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md).

> This is a language-independent wire format. It is not part of `agent-ready.yaml` v1 or `schemas/v1/`.

## Goals and limits

An event is one immutable, normalized observation in an agent session. Producers may emit richer source records, but the journal stores canonical normalized events plus content-addressed blobs for explicitly allowed payload bytes. Derived normalized events never overwrite source bytes or claim unavailable metadata.

Bounds for `0.1` (any violation is `INVALID`, never silently truncated):

| Bound                                 | Value              |
| ------------------------------------- | ------------------ |
| Canonical envelope bytes              | ≤ 65,536           |
| Payload object keys (recursive total) | ≤ 64               |
| Payload nesting depth                 | ≤ 8                |
| String length                         | ≤ 4,096 code units |
| `causes` entries                      | ≤ 16               |
| Artifact digest length                | ≤ 128 characters   |
| Journal segment events                | ≤ 10,000           |

## Envelope

| Field             | Type                                                       | Required | Meaning                                                                |
| ----------------- | ---------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `schema`          | `"agent-ready.event/0.1"`                                  | yes      | Explicit version discriminator                                         |
| `session_id`      | `ID`                                                       | yes      | Stable session identifier, scoped to a recorder instance               |
| `event_id`        | `ID`                                                       | yes      | Unique within the session                                              |
| `sequence`        | `uint` ≥ 1                                                 | yes      | Recorder append order; not proof of concurrency order                  |
| `source_sequence` | `uint` ≥ 1                                                 | yes      | Producer-local order, for gap and duplicate detection                  |
| `actor_id`        | `ID`                                                       | yes      | Originating actor (agent, tool, user, verifier, adapter)               |
| `observer_id`     | `ID`                                                       | yes      | Adapter/observer identity; observation is not authenticated identity   |
| `kind`            | `EventKind`                                                | yes      | Typed variant discriminator                                            |
| `correlation_id`  | `ID`                                                       | no       | Links requests, attempts, results, and effects                         |
| `causes`          | `ID[]`                                                     | yes      | Explicit causal predecessors; empty array when none                    |
| `logical_time`    | `uint` ≥ 0                                                 | yes      | Monotone logical tick assigned by the recorder/world                   |
| `observed_time`   | `uint` or `null`                                           | yes      | Epoch milliseconds when reliably observed; `null` otherwise            |
| `origin`          | `"mediated" \| "observed" \| "imported" \| "derived"`      | yes      | Observation boundary; only `mediated` may claim blocking               |
| `redaction`       | `"none" \| "metadata-only" \| "redacted" \| "unavailable"` | yes      | Privacy treatment applied before persistence                           |
| `payload`         | object                                                     | yes      | Bounded, typed by `kind`; blob references by digest, never raw secrets |

`ID` matches `^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$` (no whitespace, no path traversal characters beyond `/` in scoped identifiers; never used as a filesystem path segment directly).

## Initial event kinds (`0.1`)

15 real variants, covering the recorder/replay/verification vertical slice. Unknown kinds are preserved as `unknown.event` with the original kind recorded in payload only under negotiated extension rules, or rejected in strict verification; never treated as passed.

| Group                      | Kinds                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| Session                    | `session.created`, `session.failed`, `session.cancelled`, `session.completed`, `capture.gap`     |
| Intent / authority         | `policy.loaded`, `approval.requested`, `approval.granted`, `approval.denied`, `approval.revoked` |
| Tool                       | `tool.requested`, `tool.completed`, `tool.failed`, `tool.timeout`                                |
| Observation / verification | `file.mutation_observed`, `check.result`                                                         |

### Required payload fields by kind

- `session.created`: `contract_digest` (or `null`), `policy_digest` (or `null`), `adapter_id`, `adapter_version`, `capabilities` (string array)
- `session.failed` / `session.cancelled` / `session.completed`: `reason` (string, ≤ 256)
- `capture.gap`: `reason`, `first_missing_sequence` (uint), `last_missing_sequence` (uint), `source_sequence` context
- `policy.loaded`: `policy_digest`, `ruleset_version`
- `approval.*`: `grant_id`, `scope`, `actor_id`, `resource`, `expiry_logical_time` (uint or `null`); `approval.denied`/`revoked` additionally `reason`
- `tool.requested`: `tool`, `attempt` (uint ≥ 1), `request_ref` (digest string or `null` when `redaction` is `metadata-only`)
- `tool.completed`: `tool`, `attempt`, `result_ref` (digest string or `null`), `outcome` (`"succeeded"`)
- `tool.failed`: `tool`, `attempt`, `reason`, `outcome` (`"failed"`)
- `tool.timeout`: `tool`, `attempt`, `reason`, `outcome` (`"timed_out"`)
- `file.mutation_observed`: `path` (repo-relative normalized string), `before_digest` (digest or `null`), `after_digest` (digest or `null`), `evidence` (`"mediated" \| "independent_fs"`)
- `check.result`: `check_id`, `verifier_id`, `outcome` (`PASS|FAIL|INCONCLUSIVE|ERROR|SKIPPED|CANCELLED`), `subject_digest`

Every event referencing bytes uses `sha256:<64 lowercase hex>`; payload bytes themselves live in the content-addressed blob store. Redacted fields MUST be `null` plus a `redaction` marker; a missing required field is `INVALID`, not an implicit null.

## Canonical bytes and digest

Canonical bytes are produced from the normalized envelope only, not from source adapter bytes:

1. UTF-8 encoding, no BOM, no trailing newline inside the digest input.
2. Object keys sorted by ascending UTF-8 byte order; no insignificant whitespace (`,`, `:`).
3. Integers only (no exponent, no leading zeros, no fractions, no `NaN`/`Infinity`), booleans `true`/`false`, `null`.
4. Strings escaped minimally per RFC 8259 (`\"`, `\\`, control characters `\u00XX`), no unnecessary escaping.
5. Duplicate object keys and ambiguous numeric forms are rejected at parse time.
6. `event_digest = "sha256:" + lowercase_hex(SHA256(canonical_envelope_bytes))`.
7. `blob_digest = "sha256:" + lowercase_hex(SHA256(raw_allowed_payload_bytes))`, stored at `blobs/sha256/<hex>`.

Canonical vectors (input JSON → canonical UTF-8 bytes → digest) are pinned in `experimental/blood/tests/fixtures/canonical-vectors.json` and shared with TypeScript conformance tests where applicable.

## Ordering, causality, and time

- `sequence` is strictly increasing by 1 within a sealed session; duplicates and gaps produce explicit `capture.gap` events or an incomplete session status.
- `source_sequence` is monotone per `observer_id`; violations are `INVALID` or flagged as `capture.gap`.
- `logical_time` is non-decreasing with `sequence`; wall-clock order (`observed_time`) is never used to infer causality.
- `causes` and `correlation_id` provide partial-order structure; cycles are invalid.
- Every `tool.requested` has at most one terminal result (`tool.completed`, `tool.failed`, `tool.timeout`) per `(correlation_id, attempt)`; missing terminal results make replay `INCONCLUSIVE`, never a guessed success.

## JSON Schema

Normative machine-readable schema: [event-0.1.schema.json](../../../../experimental/blood/specs/event-0.1.schema.json).
