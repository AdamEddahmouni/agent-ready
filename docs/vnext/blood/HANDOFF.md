# Agent-Ready Blood assurance workstream Ã¢â‚¬â€ handoff record

Last updated: 2026-12-28 Ã‚Â· Owner: autonomous principal engineer Ã‚Â· Maintainer: Adam Eddahmouni

## Objective / selected work packages

Execute `Agent-Ready-Blood-Master-Roadmap.md` (archived at [AGENT-READY-BLOOD-MASTER-ROADMAP.md](AGENT-READY-BLOOD-MASTER-ROADMAP.md)) in staged, independently verified increments. Completed: AR-B00 (baseline/ADRs), AR-B01 (Blood probes/native foundation), AR-B02 (recorder MVP), AR-B03 (strict replay/simulated world), AR-B04 (verification v0/receipts), AR-B05 (property/fault/model-check robustness), AR-B06 (offline preview qualification), AR-B09 offline evaluation corpus/evaluator/TS conformance shim, plus independent-review remediation. Next gated work: AR-B07+ live/pilot/governance packages (issue #113Ã¢â‚¬Â¦#117).

## Repository / branch / HEAD / worktree status

- Canonical clone: `C:\Users\adame\Development\agent-ready`, origin `https://github.com/AdamEddahmouni/agent-ready.git`, default branch `main` (protected: signatures, linear history, 8 required status checks, enforce admins).
- Merged PRs: #104 (AR-B00), #105 (AR-B01), #107 (AR-B02/03/04), #108 (AR-B05), #109 (AR-B06), #110 (CI boundary/ADR-0058). #106 and #112 closed as superseded artifacts.
- Pending PR: #111 (independent-review remediation) Ã¢â‚¬â€ see `gh pr checks 111`.
- Isolated worktree used for remediation: `C:\Users\adame\AppData\Local\Temp\opencode\remediation-wt` (branch `feat/assurance-review-remediation`).

## Approved scope and decisions

- ADR-0054 (contained Blood-native experimental core, separate `agent-ready-blood` executable, v1 freeze), ADR-0055 (versioned language-independent formats, canonical JSON/NDJSON + CAS, unsigned local integrity), ADR-0056 (toolchain pins and runnable capability probes), ADR-0057 (file-backed journal, before-persistence redaction, `[.Stdio, .Env, .Fs]` capability widening), ADR-0058 (proposed, D13 reconciliation of passive measurement before active governance).
- ADR-0042 and ADR-0043 remain binding: no v1 schema/CLI/diagnostic/golden fixture change, no monorepo conversion, permanently offline deterministic core, quarantined integrations with per-capability ADRs.

## Blood compiler / source pins / platform / cache

- Compiler: `blood 0.0.26 (#2be6ca2d, store vintage #33f2e756)`, archive SHA-256 `99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb`, std-store `std-store-0.0.26-99ce75448415`.
- Upstream docs checkout: `489df473eee788008757acdb948ff38885c13e85` (newer than release; not a build input).
- `verify` package: `5e39bf1df33b6f948a10ad29dc8060682bf0233d`, `blake3:d25cf4bb535f147a3b9029e4cf117ea87a2aa94edfaf9d0b1d82c877823243f1`.
- Isolated LLVM 23.1.7; activator `C:\Users\adame\Desktop\blood\local-tools\env.ps1`; cache `C:\Users\adame\Desktop\blood\local-tools\blood-cache`. `blood` is intentionally not on system PATH; no global install/cache moved.
- Host: Windows_NT 10.0.26300.0 X64 (~16 GiB RAM, ~80 GiB free C:, no D:). Linux/macOS/ARM64 untested. Binary hash is **not** pinned (rebuilds differ with identical sources; documented reproducibility gap).

## Files changed / public schema changes

- New contained subtree `experimental/blood/`, specs `docs/vnext/blood/specs/`, evidence `docs/vnext/blood/AR-B0*.md`, ADRs `docs/decisions/0054-0058`, corpus `compatibility/assurance/v0/`, `research/assurance/EXPERIMENT-PROTOCOL.md`, `scripts/check-blood-assurance.mjs`, additive `package.json` script and `.github/workflows/ci.yml` step.
- Zero changes to frozen `src/`, `schemas/v1/`, `compatibility/adapter-output/`, `action.yml`, `pnpm-workspace.yaml`, or npm `latest`.

## What works (evidence-linked)

- Native offline core: 50 Blood tests, 0 lint findings, `blood check/test/lint/build --offline --read-only-store`, 14 offline scenarios, 11-kind fault campaign (1,100 cases, 0 false passes), 3,000 seeded cases, 16-state proven bounded protocol model with mutation gate.
- Strict schema validation, metadata-first redaction (closed `reason` vocabulary + bounded `path`/metadata grammar + secret-pattern screening), hash-linked NDJSON journal, content-addressed blobs, atomic manifest, safe path checks, evidence-based enforcement gating, unsigned receipt with full-field recomputation.
- Clean-room reproduction (`experimental/blood/scripts/cleanroom.ps1`) byte-exact against `compatibility/assurance/v0`, 20x determinism, 0 secret canary hits.
- 100k-event streaming normalize: 100,000/100,000 lines, 1,647 ms pure binary, 50.52 MB sampled peak working set.
- Evidence packs: [AR-B00](AR-B00-baseline-evidence.md), [AR-B01](AR-B01-capability-matrix.md), [AR-B02](AR-B02-recorder-evidence.md), [AR-B03](AR-B03-replay-evidence.md), [AR-B04](AR-B04-verification-evidence.md), [AR-B05](AR-B05-robustness-evidence.md), [AR-B06](../../../experimental/blood/RELEASE-QUALIFICATION.md).

## What remains unsupported

- No live agent adapter, no MCP transport, no OS isolation/enforcement, no cryptographic signing/attestation, no hosted service, no SDKs beyond the language-independent corpus, no external pilot, no fresh-agent benchmark results.
- Capture level 0 synthetic fixtures only; enforcement clauses honestly `INCONCLUSIVE` on imported evidence.
- Windows 0.x experimental; `std.crypto.sha256` unaudited pre-alpha (integrity-only); local hash chain/receipt unsigned and conditional on trusted manifest.
- ADR-0058 is `Proposed`, awaiting maintainer decision on D13.

## Commands actually run / exit codes / test counts

- `powershell -File experimental/blood/scripts/build.ps1` Ã¢â€ â€™ 50 passed | 0 failed | 0 skipped | 0 refused; lint 0 findings; build + doctor + probe exit 0.
- `powershell -File experimental/blood/scripts/cleanroom.ps1` Ã¢â€ â€™ all corpus matches true; 20x determinism 1; canary hits 0; `verify` exit 3 (INCONCLUSIVE), `receipt_verify` exit 3 (`receipt_integrity: PASS`, `assurance_verdict: INCONCLUSIVE`).
- `npx vitest run --maxWorkers=2` Ã¢â€ â€™ 82 files passed, 1,173 passed | 2 skipped. `--maxWorkers=2` used locally due to 16 GiB host memory pressure; CI unmodified.
- `pnpm format:check`, `pnpm check:action-pins`, `pnpm check:commit-signing`, `pnpm check:blood-assurance`, `pnpm lint`, `pnpm typecheck`, `pnpm conformance:check` (9/9), `pnpm test:package`, `pnpm audit --prod --audit-level=high` all pass.

## Safety / privacy / compat checks and residual risks

- Compile-time `[.Stdio, .Env, .Fs]`; CI `check:blood-assurance` enforces no `.Net`/`.Process`/FFI/unsafe/network tokens and corpus integrity.
- Three independent read-only verifications completed; all confirmed critical/high/medium defects from the first two audits remediated with regression tests (PR #111 and PR #123). Third independent verification of PR #123 confirmed all N1â€“N7 fixes and identified one residual mixed-case secret-marker bypass, fixed in PR #125 with regression test. No open workstream PRs; frozen v1 unchanged.
- Residual risks documented in [RELEASE-QUALIFICATION.md](../../../experimental/blood/RELEASE-QUALIFICATION.md) and [workstream-register.md](workstream-register.md).

## Upstream blocker IDs / minimum repro

No confirmed upstream Blood defect. Non-defect note: `blood map --sig` expects symbol names, not method paths. No public upstream issue or PR filed (requires explicit approval).

## Reviewer findings / changes fixed / unresolved findings

First independent review: 3 critical + 5 high + medium defects Ã¢â‚¬â€ all fixed in PR #111 with regression tests. Second independent review of PR #111 confirmed 1 critical self-asserted-origin enforcement bypass, 2 high (grant identity ignored, empty-bundle replay overflow trap), 1 high (nested/lowercase redaction bypass), and medium residuals (per-kind payload validation, `--seeds 00`, `--verifier`/`--strict`, profile session binding). All fixed in PR #123 with regression tests. Enforcement PASS is impossible in 0.1 without a qualified capture trust anchor; no real adapter or OS isolation exists yet.

## Next package / dependency / blocked decisions (escalate to Adam)

1. **D07/D08/D09/D11 approvals** Ã¢â‚¬â€ live adapter selection and official API audit (#113), OS isolation qualification, any live/paid model call, or upstream issue/PR filing.
2. **D12 approvals** Ã¢â‚¬â€ external pilots (DevGrid, Journey, Tempo) and cross-project data handling (#114).
3. **D13 confirmation** Ã¢â‚¬â€ accept ADR-0058 before starting active governance packages (#116/#117).
4. **Release approval (AR-B06)** Ã¢â‚¬â€ no tag, GitHub release, npm publish, or installer created; manual approval required before any public preview distribution.
5. AR-B09 offline evaluator and TypeScript conformance shim are implemented ([offline-evaluation-report.json](../../../research/assurance/offline-evaluation-report.json)); live/fresh-agent comparator runs remain gated on D08 (#115). Pre-existing baseline documentation drift recorded in AR-B00 is intentionally untouched to keep v1 frozen.
