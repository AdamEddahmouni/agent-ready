# Agent-Ready Blood native preview â€” release qualification record (AR-B06)

Date: 2026-12-28 Â· Status: **preview qualification only â€” no public tag, release, npm publish, or installer created**. Manual maintainer approval is required before any publication.

## Identity and pins

| Item                    | Value                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Experimental executable | `agent-ready-blood` (separate from stable `agent-ready` npm bin)                                                                                  |
| Native package version  | `0.0.1` experimental preview                                                                                                                      |
| Compiler banner         | `blood 0.0.26 (#2be6ca2d, store vintage #33f2e756)`                                                                                               |
| Release archive SHA-256 | `99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb`                                                                                |
| Std store               | `std-store-0.0.26-99ce75448415`                                                                                                                   |
| Upstream docs checkout  | `489df473eee788008757acdb948ff38885c13e85` (newer than release; not a build input)                                                                |
| LLVM/clang              | 23.1.7 (`clang.exe`, `lld-link.exe`), isolated workspace local                                                                                    |
| `verify` package pin    | `refs/tags/v0.0.26`, commit `5e39bf1df33b6f948a10ad29dc8060682bf0233d`, `blake3:d25cf4bb535f147a3b9029e4cf117ea87a2aa94edfaf9d0b1d82c877823243f1` |
| Package capabilities    | `[.Stdio, .Env, .Fs]` only                                                                                                                        |
| License                 | Apache-2.0 (inherited from repository root)                                                                                                       |
| Qualified host          | Windows_NT 10.0.26300.0 X64 (~16 GiB RAM)                                                                                                         |

Binary SHA-256 is **not pinned**: independent review observed differing binary hashes across rebuilds from identical pinned sources with Blood 0.0.26 on this host. Recompute `Get-FileHash dist/agent-ready-blood.exe` for each local build; treat the executable as a reproducible-source, non-reproducible-binary preview until compiler build reproducibility is qualified upstream.

## Format versions and compatibility policy

`agent-ready.event/0.1`, `agent-ready.bundle/0.1`, `agent-ready.replay/0.1`, `agent-ready.receipt/0.1`, `agent-ready.assurance-corpus/0` â€” all experimental `0.x`; breaking changes are permitted until independent implementers and a stability ADR justify `1.0`. Frozen v1 (`schemas/v1/`, CLI, diagnostics, adapter-output corpora, GitHub Action, npm `latest`) is untouched and must pass all legacy gates on every change.

## Clean-room evidence

Command: `powershell -File experimental/blood/scripts/cleanroom.ps1`

Observed: all steps `0` except `verify` = `3` and `receipt_verify` = `3` (`INCONCLUSIVE`, honest capture-gated outcome; receipt integrity `PASS`); `normalize_matches`, `replay_matches`, `verify_matches`, `receipt_matches`, `manifest_byte_exact` all `true`; `distinct_replay_outputs_20 = 1`; `secret_canary_hits = 0`. Reproduced manifest byte-identical to `compatibility/assurance/v0/demo-bundle/manifest.json`.

Measured performance on qualified host (sample, not a guarantee):

- 100k-event `normalize`: 100,000/100,000 lines, pure binary 1,647 ms, sampled peak working set 50.52 MB.
- Offline native test suite: 50 passed | 0 failed | 0 skipped | 0 refused (B05); `blood lint` 0 findings.

## Compatibility and security gates

- Legacy: `pnpm format:check`, `pnpm check:action-pins`, `pnpm check:commit-signing`, `pnpm lint`, `pnpm typecheck`, Vitest (82 files, 1,173 passed | 2 skipped), `pnpm conformance:check` (9/9), `pnpm test:package`, `pnpm audit --prod --audit-level=high`.
- Native: `blood check/test/lint/build --offline --read-only-store`, clean-room corpus reproduction, secret canary scan, 20x process determinism, conformance corpus digest verification.
- No network-capable dependency in the native package; no signing, TLS, telemetry, LLM, or API key usage.

## Limitations and residual risks

- Windows 0.x is experimental upstream; Linux/macOS/ARM64 untested; no cross-host reproducibility claim.
- Blood is pre-alpha, `std.crypto.sha256` unaudited (integrity-only, not authentication), local hash chain and receipt are unsigned and conditional on a trusted manifest â€” not tamper-proof or cryptographic provenance.
- Capture level 0 only: synthetic fixtures; no live adapters, mediation, OS isolation, or enforcement claims.
- No package manager distribution, installer, or automatic updater; install/uninstall is directory copy/delete.
- Not independently reproduced by a third party yet; manual maintainer approval required before release.

## Upstream Blood friction ledger

No confirmed upstream Blood defect at AR-B06. API note: `blood map --sig` requires symbol names rather than method paths. Any future blocker requires a minimal independent repro on pinned compiler/source/platform and explicit approval before public upstream filing.
