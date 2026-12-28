# AR-B02 â€” Flight recorder MVP: evidence pack

Date: 2026-12-28 Â· Status: implemented and measured on Windows x86-64 with Blood 0.0.26; PR pending review.
Specifications: [event format 0.1](specs/event-0.1.md), [bundle format 0.1](specs/bundle-0.1.md); [ADR-0057](../../decisions/0057-recorder-storage-capability-and-privacy-boundary.md).

## Implemented CLI (implemented commands only)

`agent-ready-blood doctor` Â· `probe` Â· `normalize` Â· `record demo --output <dir> [--gap] [--force]` Â· `session list --root <dir>` Â· `session show --root <dir>` Â· `session events --root <dir>` Â· `bundle inspect <dir>`

Exit contract: `0` ok, `1` invalid event/bundle, `2` usage or unsafe path/output refusal, `3` incomplete evidence, `10` I/O error.

## Native verification gate

```text
powershell -File experimental/blood/scripts/build.ps1
  blood check --offline --read-only-store           -> ok: check
  blood test --offline --read-only-store            -> picked=27 executed=13 passed=27 failed=0 skipped=0 refused=0
  blood lint                                        -> ok: 0 lint findings (1 benign advice: swappable_str_params in fixture helper)
  blood build --offline --read-only-store           -> dist/agent-ready-blood.exe
  doctor -> package_capabilities [".Stdio",".Env",".Fs"], bundle_schema "agent-ready.bundle/0.1"
  probe  -> {"sha256":true,"json":true,"seeded_rng":true,"tape":true,"ndjson_framing":true}
```

## Deterministic vertical slice

```text
agent-ready-blood record demo --output <demo-dir>
  -> canonical manifest.json; event_count=12; status="sealed";
     root_digest="sha256:bb3de69a7fd142d47c2ce72deccae30246a2a371e09973e8f34b28b3e3ab29fc"
agent-ready-blood bundle inspect <demo-dir>
  -> {"verdict":"ok","events":12,"root_digest":"sha256:bb3de69a7fd142d47c2ce72deccae30246a2a371e09973e8f34b28b3e3ab29fc"} (exit 0)
agent-ready-blood session list --root <parent>
  -> {"session_id":"S-demo","status":"sealed","path":"..."} (exit 0)
```

Bundle contains `manifest.json`, `events/000001.ndjson` (12 hash-linked lines), 12 content-addressed payload blobs under `blobs/sha256/`, and `README.md`. Recreating the demo into a second directory yields byte-identical manifest and segment (asserted in `recorder_tests.blood`).

## Privacy / secret canary

The synthetic fixture embeds `SYNTHETIC_SECRET_CANARY_DO_NOT_PERSIST` in unallowlisted `payload.args` and `payload.content` fields. `redaction removes secret canary before persistence` asserts the canary is present in source fixture events and absent from persisted segment, manifest, README, and blobs; independent `rg` scan over the emitted bundle directory returned no matches (exit 1).

## Fault and recovery matrix (27 native tests, all passing)

| Case                                                                | Module / test                                                   | Observed result                                                                                       |
| ------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Malformed input, duplicate keys, non-canonical numbers, invalid IDs | `core_tests.blood`                                              | `InvalidEvent` with stable reasons                                                                    |
| Tampered event digest                                               | `tampered event digest is rejected`                             | `{"verdict":"invalid","reason":"event-digest-mismatch","line":1}`                                     |
| Broken hash chain                                                   | `chain break is rejected at first divergent line`               | `invalid`, `chain-mismatch` at first divergent line                                                   |
| Duplicate / out-of-order event                                      | `segment line limits and duplicate sequence detection`          | `invalid`, `chain-mismatch` / `sequence-mismatch`                                                     |
| Truncated segment tail / count mismatch                             | `truncated segment tail is explicitly incomplete`               | `incomplete`, `event-count-mismatch`                                                                  |
| Missing blob                                                        | `missing blob is incomplete, never passing`                     | `{"verdict":"incomplete","reason":"missing-blob"}`                                                    |
| Interrupted finalize (no manifest)                                  | `missing manifest is incomplete after interrupted finalize`     | `{"verdict":"incomplete","reason":"manifest-missing"}`                                                |
| Explicit capture gap                                                | `gap demo records incomplete status and inconclusive check`     | manifest `status="incomplete"`, segment contains `capture.gap` and `check.result` with `INCONCLUSIVE` |
| Path traversal / unsafe roots                                       | `path traversal and unsafe roots are refused`                   | `unsafe-bundle-path` / `unsafe-root`                                                                  |
| Quotas                                                              | `core_tests`, `recorder_tests`                                  | oversize line, embedded newline, too-many-lines, oversize segment rejected                            |
| Determinism                                                         | `sealed demo bundle reloads independently and is deterministic` | two independent MemFs bundles byte-identical; inspector returns `ok`                                  |

## 100k-event bounded streaming stress

Command: `powershell -File experimental/blood/scripts/stress.ps1 -Events 100000`, plus pure-binary timing via `cmd /c`.

| Metric                                                             | Measured                                                           |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Events requested / output lines                                    | 100,000 / 100,000 (exit 0)                                         |
| Input bytes / output bytes                                         | 47,355,575 / 54,555,575                                            |
| Pure binary normalize duration (includes process startup)          | 1,647 ms                                                           |
| Harness end-to-end duration (includes PowerShell stdin generation) | 7,797 ms                                                           |
| Peak working set (sampled during streaming)                        | 50.52 MB                                                           |
| Output SHA-256                                                     | `0FDFDB267E7627958BF6685B25EED40DE172B3D0BFEEE82B199E2B484F9C64E6` |
| Host                                                               | Windows_NT 10.0.26300.0 X64                                        |

This is a measured sample on one host, not a performance guarantee. Normalization buffers up to 256 canonical lines per stdout write and caps stdin at 64 MiB.

## Legacy gate verification notes

`pnpm format:check`, `pnpm check:action-pins`, `pnpm check:commit-signing`, `pnpm lint`, `pnpm typecheck`, `npx vitest run --maxWorkers=2` (82 files passed, 1,173 passed | 2 skipped), `pnpm conformance:check` (9/9), and `pnpm test:package` all passed. On this 16 GiB host (~3 GiB free during measurement), default Vitest fork parallelism produced transient V8 Zone OOM crashes in unrelated worker forks; bounding local workers to 2 produced a clean full run with unchanged test acceptance. CI runs unmodified.

## Honest limitations

- Capture level `0` (synthetic fixture); no live adapters, no mediation, no enforcement claim.
- Unsigned local hash chain conditional on a trusted manifest; not tamper-proof and not cryptographic provenance.
- Host filesystem capability widened to `[.Stdio, .Env, .Fs]` (ADR-0057); `.Net`, `.Process`, `.Db`, `.Random`, `.Clock`, `.Tty`, `.Scheduler` remain ungranted.
- Windows 0.x remains experimental upstream; Linux/macOS untested. `std.crypto.sha256` is unaudited pre-alpha and used only for integrity digests.
- Bundle `0.1` has no compression, index, multi-segment rotation, cross-process writer arbitration, or durable fsync of every segment line; crash truncation is detected as `incomplete`, not silently repaired.
