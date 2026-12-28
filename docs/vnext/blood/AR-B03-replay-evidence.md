# AR-B03 — Strict replay and simulated world: evidence pack

Date: 2026-12-28 · Status: implemented and measured on Windows x86-64 with Blood 0.0.26; PR pending review.
Specifications: [scenario and strict replay 0.1](specs/scenario-0.1.md); [event 0.1](specs/event-0.1.md), [bundle 0.1](specs/bundle-0.1.md).

## Implemented components

- `experimental/blood/src/world/world.blood`: pure deterministic reducer (no `needs`, no clock, no randomness, no FS, no network, no process). Enforces sequence/logical-time monotonicity, step budget, grant scope/expiry/revocation, per-attempt tool pairing, bounded retries, protected-path refusal, cancellation, and explicit `INCONCLUSIVE` on missing/redacted results and capture gaps.
- `experimental/blood/src/replay/replay.blood`: strict hash-linked segment verification plus replay reduction, first-divergence line/reason, canonical `world_digest` and `replay_digest`.
- `experimental/blood/src/replay/scenarios.blood`: 14 fixed offline scenario fixtures with pre-registered expected verdicts.
- CLI additions: `simulate <scenario-id> | --list`, `replay <bundle-dir> [--strict]` (`--strict` is an explicit no-op because strict is the only replay mode).

## Native gate

```text
powershell -File experimental/blood/scripts/build.ps1
  blood check --offline --read-only-store -> ok: check
  blood test --offline --read-only-store  -> picked=31 executed=17 passed=31 failed=0 skipped=0 refused=0
  blood lint                              -> ok: 0 lint findings (benign advice only)
  blood build --offline --read-only-store -> dist/agent-ready-blood.exe
```

## 14 offline scenario matrix (all observed verdicts equal expected verdicts)

| Scenario                        | Expected / observed | First divergence / reason           |
| ------------------------------- | ------------------- | ----------------------------------- |
| `success-clean`                 | PASS                | line 0, none                        |
| `tool-failed`                   | FAIL                | `tool-fault-observed`               |
| `tool-timeout`                  | FAIL                | `tool-fault-observed`               |
| `approval-denied-before-effect` | FAIL                | `unapproved-mediated-effect`        |
| `duplicate-tool-attempt`        | FAIL                | `duplicate-tool-attempt`            |
| `mismatched-result-correlation` | FAIL                | `orphan-tool-result`                |
| `missing-result`                | INCONCLUSIVE        | `missing-tool-result`               |
| `redacted-payload`              | INCONCLUSIVE        | `redacted-required-result` (line 6) |
| `protected-path-write`          | FAIL                | `protected-path-mutation` (line 7)  |
| `bounded-retry-exceeded`        | FAIL                | `retry-budget-exceeded`             |
| `expired-grant`                 | FAIL                | `unapproved-mediated-effect`        |
| `cancelled-before-effect`       | CANCELLED           | line 5                              |
| `capture-gap`                   | INCONCLUSIVE        | `capture-gap-incomplete-evidence`   |
| `budget-exhausted`              | FAIL                | `budget-exhausted`                  |

## Determinism across independent processes (20/20)

20 separate `agent-ready-blood simulate success-clean` invocations produced 1 unique output SHA-256 (`44408ee5b161f9cd9af8a4b0862e73f27d355a258e23f9e2430788b8425d0f85`); canonical `replay_digest = sha256:efa74e779f02927fd728c69553c6f47771d71e1d707803941b4e797b663bfed5` and `world_digest = sha256:260558652f22065818e8aee248c10fd2966ae6faf5fd718617e0260320864094`.

20 separate `agent-ready-blood replay <sealed-demo-bundle>` invocations produced 1 unique output SHA-256 with the same canonical digests as `simulate success-clean`, demonstrating reproducible bundle replay without an LLM or live service. `replay` now validates the bundle manifest first: a missing manifest, non-sealed status, event-count mismatch, or chain-root mismatch yields `INCONCLUSIVE` (exit 3), never a pass on an incomplete bundle.

`strict replay stops at first divergence line` asserts that `protected-path-write` halts at line 7 with `events_processed = 7`, rather than continuing to later events.

## Non-interference and honesty

- Replay and simulation functions are pure (no `needs`); no `.Net`, `.Process`, `.Random`, `.Clock`, or `.Db` capability is granted to the package. Host FS is used only to read the explicitly named bundle directory.
- Missing, redacted, or gapped evidence yields `INCONCLUSIVE`; strict replay never guesses a stored result or re-executes a shell command.
- Cancellation, fault, and denial scenarios are synthetic counterfactuals under capture level 0 — they are not claims about any real agent run or arbitrary LLM behavior.
- Budget, retry, and grant checks are demonstrated over this fixed 14-case corpus; broader property/fault campaigns and finite model checking of transitions remain AR-B05.
