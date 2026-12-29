# AR-B06 inspector extension — deterministic bundle diff and session compare: evidence pack

Date: 2026-12-28 · Status: implemented, independently reviewed, and verified on Windows x86-64 with Blood 0.0.26.

## Implemented surface

- Pure module `experimental/blood/src/inspect/compare.blood` (`agent-ready.assurance-compare/0.1`): deterministic comparison of two bundle manifests/segments with optional receipt verification, no services/clock/randomness/LLM/network. Every untrusted string is JSON-encoded via `std.json.encode` before interpolation.
- CLI:
  - `agent-ready-blood diff <bundle-a> <bundle-b> [--receipt-a <file>] [--receipt-b <file>]`
  - `agent-ready-blood session compare --root <parent> --a <session-dir> --b <session-dir> [--receipt-a <file>] [--receipt-b <file>]`
- Exit contract (derived from parsed structured report fields, never substring matching): `0` identical, `1` divergent or invalid receipt, `2` usage/unparseable report, `3` incomplete or inconsistent bundle, `10` I/O error. Non-UTF-8 inputs emit an explicit stderr diagnostic and exit `1`.
- Report fields (canonical JSON, sorted keys, wrapped with `comparison_digest`): `common_events`, `divergence_line`, `divergence_reason`, `event_count_a/b`, `first_difference_field`, `identical`, `only_in_a/b`, `outcomes_digest_a/b`, `receipt_a/b`, `replay_verdict_a/b`, `root_digest_a/b`, `schema`, `session_a/b`, `status_a/b`. No event payload free text is ever echoed into the comparison report.
- `identical=true` additionally requires both manifests to be `sealed` and internally consistent (`event_count`, `root_digest`, `capture` object), equal session IDs and capture levels, `PASS` replay verdicts on both sides, equal outcomes/assertion digests and verdicts, and `receipt_integrity: PASS` for any supplied receipt.

## Measured CLI results

```text
record demo --output a ; record demo --output b ; record demo --output gap --gap
verify a --receipt-out ra.json ; verify b --receipt-out rb.json

diff a b
  -> identical=true, divergence_reason=identical, common_events=12,
     comparison_digest=sha256:f3aa15c1f6ce6a08f5c6af67605b04b20ef864b185e3504d5b44f2f573d0c155 (exit 0)

diff a b --receipt-a ra.json --receipt-b rb.json
  -> identical=true, receipt_a/b integrity=PASS, assurance_verdict=INCONCLUSIVE,
     comparison_digest=sha256:77223fa245a956d37dbcffc565e423ab77043e47d145ef9560aa93db279d7ba3 (exit 0)

diff a gap
  -> identical=false, divergence_line=13, divergence_reason=event-count-mismatch,
     only_in_b=2, status_b=incomplete, replay_verdict_a=PASS, replay_verdict_b=INCONCLUSIVE,
     outcomes_digest_a != outcomes_digest_b,
     comparison_digest=sha256:9f5f2a632846734b2787a04643bc6284b29cd9c147d12e1ebc9f4199c0c9d309 (exit 1)

session compare --root <parent> --a a --b b
  -> identical=true, same comparison_digest as `diff a b` (exit 0)
```

## Independent review and adversarial verification (D1–D6 closed)

An independent read-only review of the initial implementation found six confirmed defects; all are closed with native regression tests and CLI probes:

| Finding                                                                                                  | Fix                                                                                                            | Verified probe result                                                       |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| D1: raw string interpolation allowed manifest JSON injection (`"identical":true`) and false exit 0       | `std.json.encode` on all untrusted values; structured exit-code parsing                                        | `manifest-mismatch`, `identical=false`, valid JSON, exit 1; no injected key |
| D2: raw receipt-digest split disagreed with parsed JSON and echoed arbitrary text                        | `std.json.Doc.parse` + `field(...,"receipt_digest")` + `sha256:`+64-hex validation                             | no arbitrary text in report; `receipt-integrity-invalid`, exit 1            |
| D3: `root-digest-mismatch` overwrote `incomplete-bundle`                                                 | manifest-consistency check after root check gives `incomplete-bundle` precedence                               | draft status + changed root → `incomplete-bundle`, exit 3                   |
| D4: silent/misleading exit on malformed UTF-8 or truncated segment                                       | explicit stderr diagnostics; truncated segment still yields a canonical report                                 | `diff: receipt-a not UTF-8`, exit 1                                         |
| D5: `identical=true` on empty invalid sealed bundles, different session IDs, or different capture levels | strict manifest consistency, identity, replay PASS, and verdict equality gating                                | `incomplete-bundle` exit 3; `manifest-mismatch` exit 1                      |
| D6: vacuous outcomes-digest assertion and weak forgery test                                              | real outcomes-digest inequality assertion; re-sealed forged PASS receipt test; injection/empty/truncated tests | `receipt-integrity-invalid`, `identical=false`, exit 1                      |

## Regression and adversarial coverage (57 native tests total, 7 new)

- `identical sealed bundles compare deterministically over 20 runs`
- `tampered canonical event stops at first divergence line`
- `capture gap compare reports status, coverage and verdict differences`
- `forged receipt and incomplete bundle never compare as identical`
- `hostile event text never appears in comparison output`
- `manifest and receipt injection cannot forge identical or echo arbitrary keys`
- `empty sealed segment and mismatched identity never compare identical`

## Honest limitations

- Compares canonical journals, manifests, and digests only; does not re-run external agents or live tools.
- A passing `diff` identity means byte-identical normalized evidence and verdicts under the same verifier/profile, not real-world correctness.
- `diff` uses the same fixed candidate/policy/verifier/budget defaults as `verify`; receipts generated with custom `verify` flags are reported as `INVALID` rather than silently accepted.
- Capture-level-0 enforcement clauses remain `INCONCLUSIVE` in both bundles and are reported honestly in receipt verdicts.
