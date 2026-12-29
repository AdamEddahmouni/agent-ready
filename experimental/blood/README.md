# Agent-Ready Blood-native experimental core

Experimental, offline, local-first native implementation of the [Agent-Ready Blood Master Roadmap](../../docs/vnext/blood/AGENT-READY-BLOOD-MASTER-ROADMAP.md). Governed by [ADR-0054](../../docs/decisions/0054-blood-native-experimental-assurance-core.md), [ADR-0055](../../docs/decisions/0055-assurance-format-versioning-and-canonical-integrity.md), and [ADR-0056](../../docs/decisions/0056-blood-toolchain-pin-and-capability-qualification.md).

**Not part of the frozen v1 package.** No changes to `src/`, `schemas/v1/`, `package.json`, `action.yml`, or existing golden fixtures.

## Status (AR-B02 through AR-B05 implemented)

- Native `agent-ready-blood` binary, `caps: [.Stdio, .Env, .Fs]` per [ADR-0057](../../docs/decisions/0057-recorder-storage-capability-and-privacy-boundary.md), pinned to Blood `0.0.26` and `verify` via `package.lock`.
- Implemented commands: `doctor`, `probe`, `normalize`, `record demo`, `session list|show|events`, `bundle inspect`, `diff`, `session list|show|events|compare`, `simulate`, `replay`, `verify`, `receipt verify`, `test --campaign`, `model-check`.
- Canonical `agent-ready.event/0.1` codec, `agent-ready.bundle/0.1` hash-linked journal + CAS payload store with before-persistence metadata-only redaction, and pure strict replay reducer with 14 offline scenario fixtures.
- 57 native tests including seeded canonicalization properties, `std.sys.MemFs`/fixed clock/`Tasks.Deterministic` probes, `pkg/verify` finite models, recorder fault/recovery matrix, replay verdict/determinism checks, capture-gated assertion/receipt recomputation, 11-kind fault campaign, and bounded model checking with mutation gate.
- Evidence: [AR-B01 capability matrix](../../docs/vnext/blood/AR-B01-capability-matrix.md), [AR-B02 recorder evidence](../../docs/vnext/blood/AR-B02-recorder-evidence.md), [AR-B03 replay evidence](../../docs/vnext/blood/AR-B03-replay-evidence.md), [AR-B04 verification evidence](../../docs/vnext/blood/AR-B04-verification-evidence.md), [AR-B05 robustness evidence](../../docs/vnext/blood/AR-B05-robustness-evidence.md), [AR-B06 diff/session compare evidence](../../docs/vnext/blood/AR-B06-diff-compare-evidence.md).

## Build (Windows x86-64, pinned toolchain)

```powershell
powershell -File experimental/blood/scripts/build.ps1
```

The script dot-sources the workspace-local `env.ps1` (`C:\Users\adame\Desktop\blood\local-tools` by default, overridable via `-BloodHome`) and runs `blood check --offline --read-only-store`, `blood test --offline --read-only-store`, `blood lint`, `blood build --offline --read-only-store -o dist/agent-ready-blood.exe`, `doctor`, and `probe`. It does not modify system PATH or move caches.

```powershell
# Deterministic normalization demo
cmd /c 'experimental\blood\dist\agent-ready-blood.exe normalize < experimental\blood\tests\fixtures\canonical-input.ndjson'

# Record and independently inspect a synthetic sealed bundle
experimental\blood\dist\agent-ready-blood.exe record demo --output <bundle-dir>
experimental\blood\dist\agent-ready-blood.exe bundle inspect <bundle-dir>

# Strict replay and pure offline scenario simulation
experimental\blood\dist\agent-ready-blood.exe replay <bundle-dir>
experimental\blood\dist\agent-ready-blood.exe simulate --list
experimental\blood\dist\agent-ready-blood.exe simulate success-clean

# Capture-gated verification and unsigned receipt recomputation
experimental\blood\dist\agent-ready-blood.exe verify <bundle-dir> --receipt-out receipt.json
experimental\blood\dist\agent-ready-blood.exe receipt verify receipt.json --bundle <bundle-dir>

# Seeded fault campaign and bounded model checking
experimental\blood\dist\agent-ready-blood.exe test --campaign --seeds 100
experimental\blood\dist\agent-ready-blood.exe model-check --max-states 512 --max-depth 16

# 100k-event bounded streaming stress
powershell -File experimental/blood/scripts/stress.ps1 -Events 100000
```

## Documentation

- [Quickstart](docs/quickstart.md) — zero-agent offline hello and reproduction commands.
- [Troubleshooting](docs/troubleshooting.md) — pinned toolchain, Windows quirks, honest limits.
- [Release qualification](RELEASE-QUALIFICATION.md) — pins, clean-room evidence, compatibility corpus, and residual risks.
- [Assurance compatibility corpus v0](../../compatibility/assurance/v0/README.md) — byte-exact golden vectors for external implementations.

## Limitations

Windows 0.x support is experimental upstream; `std.crypto.sha256` is unaudited pre-alpha and used only for content digests, not authentication. The core has no network, LLM, or host process capability; `.Fs` is used only for explicit bundle output paths. Linux/macOS are untested. See the [capability matrix](../../docs/vnext/blood/AR-B01-capability-matrix.md) and [AR-B02 evidence](../../docs/vnext/blood/AR-B02-recorder-evidence.md) for `verified`, `experimental`, `gap`, and `unsupported` entries with exact probe commands.
