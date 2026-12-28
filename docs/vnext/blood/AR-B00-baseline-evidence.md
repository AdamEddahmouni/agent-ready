# AR-B00 — Baseline, scope, and architectural decisions: evidence pack

Date: 2026-12-28 · Status: measured baseline for the Blood-native assurance workstream
Owner: Adam Eddahmouni · Roadmap source: `Agent-Ready-Blood-Master-Roadmap.md`

Archived verbatim (Prettier whitespace-only formatting applied) at
[AGENT-READY-BLOOD-MASTER-ROADMAP.md](AGENT-READY-BLOOD-MASTER-ROADMAP.md).
Original attachment SHA-256:
`AA5DF5CCD231D8ABDD176C941025C7CB96B433831F8BD1A78C4DF239897D93C5`;
formatted copy SHA-256:
`938E3786F4665FA1228A7B5FDEBE7DBED3BC225014F6A65884065321EFD0BFF1`.

> This record reports commands actually executed and their observed output. It is a
> baseline, not a claim about untested platforms or future capabilities.

## 1. Canonical repository state

| Field                                | Measured value                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local path                           | `C:\Users\adame\Development\agent-ready`                                                                                                                                                                                                                                                                                                                                                                                         |
| Origin                               | `https://github.com/AdamEddahmouni/agent-ready.git`                                                                                                                                                                                                                                                                                                                                                                              |
| Default branch                       | `main`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| HEAD at start                        | `89aff6a88da46a3da6390cb49e49669f8ff01eb0` (`2026-12-07T22:34:14-05:00`, `research: adopt frozen v3 benchmark protocol with verification applicability`)                                                                                                                                                                                                                                                                         |
| Working tree at start                | clean (`git status --porcelain` empty)                                                                                                                                                                                                                                                                                                                                                                                           |
| Package                              | `@adameddahmouni/agent-ready@0.7.0`, Apache-2.0, ESM                                                                                                                                                                                                                                                                                                                                                                             |
| Declared toolchain                   | Node `>=20.0.0`, `pnpm@10.0.0`, `.nvmrc` = `20`                                                                                                                                                                                                                                                                                                                                                                                  |
| Measured toolchain                   | Node `v22.23.5`, `pnpm 10.0.0`, `git 2.56.0.windows.2`, `gh 2.92.0`, logged in as `AdamEddahmouni`                                                                                                                                                                                                                                                                                                                               |
| Commit signing                       | `gpg.format=ssh`, `user.signingkey=C:\Users\adame\.ssh\agent-ready-release-signing.pub`, `tag.gpgsign=true`, allowed signers `C:/Users/adame/.ssh/allowed_signers`                                                                                                                                                                                                                                                               |
| Protected paths (`agent-ready.yaml`) | `.env*`; generated `dist/**`; ignored `node_modules/**`, `coverage/**`                                                                                                                                                                                                                                                                                                                                                           |
| Branch protection (`main`)           | `required_signatures: true`, `enforce_admins: true`, `required_linear_history: true`, `allow_force_pushes: false`, `allow_deletions: false`, `required_conversation_resolution: true`; 8 required status checks: `verify (ubuntu-latest)`, `verify (windows-latest)`, `verify (macos-latest)`, `node 20 (ubuntu-latest)`, `node 22 (ubuntu-latest)`, `dependency audit`, `analyze (javascript-typescript)`, `benchmark protocol` |

### Open GitHub issues and PRs at baseline (`gh`)

- Open issues: #95 (`action.yml` fails for callers without `packageManager: pnpm@…`), #62 (publish Phase 1 result and record Phase 2 go/no-go), #61 (execute full 78-trial Phase 1 benchmark), #42 (Phase 1 benchmark protocol), #41 (evaluate twin/query).
- Open PRs: #103, #102, #101 (Dependabot), #93 (`release: 0.8.0`).
- Notable merged probes: #96–#99 (signed-commit / mergeability probes), #100 (`release/0.8.0` consolidation), #91 (cross-spawn patch), #90 (stale status reconciliation).

## 2. Exact legacy quality gate results (clean `pnpm install --frozen-lockfile`)

All commands ran in `C:\Users\adame\Development\agent-ready` on Windows with Node 22.23.5. Exit codes are recorded from `$LASTEXITCODE`.

| Command                                | Exit | Observed result                                                                                                   |
| -------------------------------------- | ---: | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm install --frozen-lockfile`       |    0 | 143 packages installed, lockfile up to date                                                                       |
| `pnpm format:check`                    |    0 | `All matched files use Prettier code style!`                                                                      |
| `pnpm check:action-pins`               |    0 | `Verified immutable pins in 5 action files.`                                                                      |
| `pnpm check:commit-signing`            |    0 | `No commits to check in origin/main..HEAD.`                                                                       |
| `pnpm lint`                            |    0 | no diagnostics                                                                                                    |
| `pnpm typecheck`                       |    0 | no diagnostics                                                                                                    |
| `pnpm test`                            |    0 | `Test Files 79 passed                                                                                             | 3 skipped (82)`; `Tests 1167 passed | 8 skipped (1175)`; duration 30.22 s |
| `pnpm build`                           |    0 | `dist` compiled and build info written                                                                            |
| `pnpm conformance:check`               |    0 | 9 conformance cases (snapshot format 1): 9 match, 0 differ, 9 schema-valid, 1 `unsupported`, 1 `known-inaccurate` |
| `pnpm test:package`                    |    0 | `Package smoke test passed (production-only install).`                                                            |
| `pnpm audit --prod --audit-level=high` |    0 | `No known vulnerabilities found`                                                                                  |

No pre-existing gate failures were observed on Windows/Node 22. `pnpm install` reported that `esbuild`'s build script was ignored by pnpm's default policy; tests, build, and package smoke still passed.

### Repository inventory (source inspection)

- `src/` 97 files; `tests/` 98 files (82 `*.test.ts`); `conformance/` 63 files; `compatibility/` 23 files; `docs/` 110 files; `research/` 54 files; `schemas/` 9 files; `examples/` 24 files.
- 13 top-level CLI commands / 15 leaf commands: 11 frozen v1 (`validate`, `inspect`, `generate`, `check`, `analyze`, `schema`, `doctor`, `explain`, `init`, `upgrade`, `verify`) plus `discover` and `twin build` / `twin query`.
- `src/index.ts`: 42 exported values + 52 exported types; 78 diagnostic codes in `src/diagnostics/codes.ts` (64 error, 14 warning); exit codes 0/1/2/3/10.
- No Blood-specific code, docs, or hooks existed in the repository (`/blood/i` had 0 matches before this workstream).

### Documentation inconsistencies found (baseline facts, not fixed here)

1. Founding vNext docs (`VISION.md` header, ADR-0041/0042/0043, RFC-0001, `threat-model-vnext.md`) still describe the shipped line as v0.6.x/v0.6.1, while `package.json`, `README.md`, and `CHANGELOG.md` establish v0.7.0 with `discover`/`twin` shipped.
2. `ROADMAP.md` strict non-goals still name the shipped composite action, publication workflow, framework-adjacent discovery, and repository-scope documentation analysis as non-goals; its header supersedes forward-looking sections, but `GOVERNANCE.md` and `CONTRIBUTING.md` still point to them.
3. `README.md` states "1,162 automated tests across 81 test files"; measured on this checkout: 1,167 passed / 8 skipped across 79 passed / 3 skipped files (82 `*.test.ts` files on disk).
4. `agent-ready.yaml` `verification.required` lists 6 commands and omits `pnpm conformance:check` and `pnpm check:commit-signing`, both of which CI runs.

These are recorded as baseline findings; none are changed by the Blood-native workstream so the frozen v1 surface stays untouched.

## 3. Blood toolchain pin and host qualification

| Field                      | Measured value                                                                                                                                                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `blood` on system PATH     | absent (`Get-Command blood` → not found)                                                                                                                                                                                                                  |
| Installed release compiler | `C:\Users\adame\Desktop\blood\local-tools\blood-toolchain\bin\blood.exe` → `blood 0.0.26 (#2be6ca2d, store vintage #33f2e756)`                                                                                                                            |
| Release archive SHA-256    | `99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb` (`blood-0.0.26-windows-x86_64.zip`)                                                                                                                                                    |
| Std store                  | `std-store-0.0.26-99ce75448415` (shipped with the release)                                                                                                                                                                                                |
| Isolated LLVM              | `C:\Users\adame\Desktop\blood\local-tools\llvm\LLVM\bin`, `clang.exe` 23.1.7, `lld-link.exe`                                                                                                                                                              |
| Environment activator      | `C:\Users\adame\Desktop\blood\local-tools\env.ps1` (sets PATH, `BLOOD_CACHE_DIR`, `BLOOD_STD_STORE`; does not change user PATH)                                                                                                                           |
| Upstream checkout          | `C:\Users\adame\Desktop\blood\upstream\blood`, `https://github.com/anomalyco/blood.git`, HEAD `489df473eee788008757acdb948ff38885c13e85` (`dev`, clean), `2026-12-28T19:41:00Z`, `fix(check): copy view-bearing move args and keep payload views (#4922)` |
| Version drift caveat       | Release compiler `0.0.26` predates upstream HEAD `489df473e`; probes must pin the release toolchain and std-store, not assume HEAD parity                                                                                                                 |
| Host                       | Windows x86-64, experimental in Blood 0.x per upstream `docs/windows-bootstrap.md`; `pwsh` 7 absent (PowerShell 5.1 default), so `pwsh`-dependent upstream bootstrap scripts are unavailable                                                              |
| Storage                    | Only `C:` exists (~80 GiB free); `D:\` does not exist. Blood cache `C:\Users\adame\Desktop\blood\local-tools\blood-cache` (~2.8 GB); no global caches or tools moved                                                                                      |
| Upstream skill/docs        | `skills/blood/SKILL.md`, `docs/style.md`, `docs/invariants.md`, `docs/compiler-workflow.md`, `docs/windows-bootstrap.md` present in upstream checkout; a release-pinned skill copy exists in the toolchain share directory                                |

## 4. Compatibility and governance boundaries for this workstream

- **Frozen:** `schemas/v1/`, the 11 v1 commands, `src/`, diagnostic registry, exit codes, `--json` shapes, `src/index.ts`, `compatibility/adapter-output/`, `action.yml`, npm package `files[]`, and all existing golden fixtures remain unchanged.
- **Additive experimental surface:** a contained `experimental/blood/` native package plus `docs/vnext/blood/` specification/evidence/docs, with independent format versions and a separate native executable name (`agent-ready-blood`). No workspace conversion, no changes to `pnpm-workspace.yaml`, no v1 schema changes.
- **Offline core (ADR-0043):** no network, no LLM, no API keys or ambient credentials in the deterministic core. Networked/agent integrations stay quarantined behind separate ADRs with one-way dependencies.
- **Publication gates:** no tags, releases, npm publishes, global config changes, upstream issues/PRs, or protected branch changes without explicit maintainer authorization. Local commits are signed; PRs and merges respect branch protections and required status checks.

## 5. Known baseline risks

| ID   | Risk                                                                                                                     | Mitigation / current status                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | Blood Windows support is experimental in 0.x; compiler is pre-alpha with ownership-checker gaps and unaudited crypto/TLS | Pin 0.0.26 + std-store hash; qualify by runnable probes; no production security claims; no unaudited crypto/TLS                                                       |
| R-02 | Release compiler 0.0.26 ≠ upstream dev HEAD `489df473e`                                                                  | Record both pins; probe against the installed release binary; treat upstream HEAD only as documentation reference until compiler/source parity is proven              |
| R-03 | `blood` not on PATH, `pwsh` absent                                                                                       | Use workspace-local `env.ps1` / explicit binary path in reproducible scripts; avoid `pwsh`-only upstream procedures                                                   |
| R-04 | Branch protection requires signatures and 8 CI checks including 3 OS matrices                                            | Use SSH-signed commits; PRs must pass required checks; no bypass                                                                                                      |
| R-05 | vNext docs vs v0.7.0 status drift can mislead implementers                                                               | Treat `package.json`, `README.md`, `CHANGELOG.md`, and measured gate results as authoritative for shipped state; keep new docs explicit about shipped vs experimental |

## 6. Scope of the first implementation PRs

1. **PR 1 (this branch):** baseline evidence pack, ADRs 0054–0056, workstream/decision/risk/capability registers. No product behavior change.
2. **PR 2 (AR-B01):** toolchain pin + contained native package + minimal runnable `agent-ready-blood doctor` + capability probes + offline native test gate; legacy gates unchanged.
3. **PR 3 (AR-B02/events):** versioned event/session schema, canonical codec, fixture producer, golden/adversarial corpus.
4. **PR 4 (AR-B02/recorder):** bounded journal, CAS, redaction, manifest, crash recovery, inspector CLI.
5. **PR 5 (AR-B03):** service-injected world, strict replay, divergence artifact, deterministic seed tests.
6. **PR 6 (AR-B04):** assertion evaluator with capture gating, independent outcome check, unsigned receipts, offline end-to-end demo.
