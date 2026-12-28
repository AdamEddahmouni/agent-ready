# Bundle format `agent-ready.bundle/0.1` (draft, implementation-aligned)

Status: draft for AR-B02; governed by [ADR-0055](../../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md) and [ADR-0057](../../../decisions/0057-recorder-storage-capability-and-privacy-boundary.md).

## Layout

```text
<bundle-root>/
  manifest.json                     # canonical JSON, agent-ready.bundle/0.1
  events/000001.ndjson              # ≤ 10,000 hash-linked event lines
  blobs/sha256/<64 lowercase hex>   # content-addressed canonical payload bytes
  README.md                         # reproduction instructions and limitations
```

No compression, symbolic links, or archive extraction in `0.1`. Only the fixed relative paths above and `blobs/sha256/<64 hex>` are legal; `..`, absolute escapes, unknown paths, and non-hex digest segments are rejected before any filesystem access.

## Segment line

Each line in `events/000001.ndjson` is three space-separated fields followed by `\n`:

```text
<event_digest> <chain_digest> <canonical_event_json>
```

- `event_digest = "sha256:" + SHA256(UTF8(canonical_event_json))`.
- `chain_digest = "sha256:" + SHA256(UTF8(prev_chain + ":" + event_digest))`, where `prev_chain` is the previous line's `chain_digest` and genesis is 64 ASCII zeros.
- `sequence` must be strictly increasing from 1 by 1. Wall-clock order is never causal order.

## Manifest

Canonical JSON with sorted keys; required fields:

| Field              | Type                       | Meaning                                                    |
| ------------------ | -------------------------- | ---------------------------------------------------------- |
| `schema`           | `"agent-ready.bundle/0.1"` | Version discriminator                                      |
| `session_id`       | string                     | Stable session identifier                                  |
| `status`           | `"sealed" \| "incomplete"` | Session lifecycle status; unknown gaps force `incomplete`  |
| `event_schema`     | `"agent-ready.event/0.1"`  | Event envelope version                                     |
| `event_count`      | integer                    | Exact number of segment lines                              |
| `segment`          | `"events/000001.ndjson"`   | Authoritative journal path                                 |
| `root_digest`      | `sha256:<64 hex>`          | Final `chain_digest` of the segment                        |
| `redaction`        | `"metadata-only"`          | Privacy treatment applied before persistence               |
| `capture`          | object                     | `origin`, `capture_level`, `coverage`, `gaps`, `redaction` |
| `limitations`      | string[]                   | Explicit capture and integrity limitations                 |
| `recorder_version` | string                     | Implementation identity                                    |
| `artifacts`        | array                      | `{event_id, digest, path}` for canonical payload blobs     |

The manifest is written atomically after segment and blob writes. An absent manifest is `incomplete`, never sealed.

## Inspector verdicts and exit codes

`agent-ready-blood bundle inspect <dir>` independently recomputes every event digest, chain digest, sequence, event count, root digest, and artifact blob digest from the canonical journal. It emits a canonical JSON report with `verdict` of `ok`, `incomplete`, or `invalid` and a stable `reason` (plus `line` for line-specific failures).

CLI exit contract: `0` ok, `1` invalid, `2` usage/output refusal, `3` incomplete, `10` I/O error.

Key reasons: `manifest-missing` (incomplete), `segment-missing` (incomplete), `truncated-tail` (incomplete), `event-count-mismatch` (incomplete), `missing-blob` (incomplete), `event-digest-mismatch` (invalid), `chain-mismatch` (invalid), `sequence-mismatch` (invalid), `root-digest-mismatch` (invalid), `blob-digest-mismatch` (invalid), `unsafe-bundle-path` (invalid).

## Redaction and integrity limits

- Redaction runs before persistence: payload keys are filtered to a fixed metadata allowlist; unknown free-text fields, arguments, and raw file contents are dropped, never written to segment, blobs, manifest, or reports.
- A local hash chain detects accidental corruption and some edits conditional on a trusted manifest. It is **not** tamper-proof or cryptographically authenticated against an attacker who can rewrite an entire local bundle. No signing, custody, enforcement, or completeness guarantee is claimed.
- Capture level `0` denotes a synthetic fixture; no live agent adapter or enforcement exists in this version.
