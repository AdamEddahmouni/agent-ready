# Agent-Ready Blood-native experimental core

Experimental, offline, local-first native implementation of the [Agent-Ready Blood Master Roadmap](../../docs/vnext/blood/AGENT-READY-BLOOD-MASTER-ROADMAP.md). Governed by [ADR-0054](../../docs/decisions/0054-blood-native-experimental-assurance-core.md), [ADR-0055](../../docs/decisions/0055-assurance-format-versioning-and-canonical-integrity.md), and [ADR-0056](../../docs/decisions/0056-blood-toolchain-pin-and-capability-qualification.md).

**Not part of the frozen v1 package.** No changes to `src/`, `schemas/v1/`, `package.json`, `action.yml`, or existing golden fixtures.

## Status (AR-B01 qualified)

- Native `agent-ready-blood` binary, `caps: [.Stdio, .Env]`, pinned to Blood `0.0.26` and `verify` via `package.lock`.
- Implemented commands: `doctor`, `probe`, `normalize` (NDJSON stdin → canonical `<digest> <canonical-json>` lines).
- Canonical event codec for `agent-ready.event/0.1` (see [`specs/event-0.1.schema.json`](specs/event-0.1.schema.json) and [specification](../../docs/vnext/blood/specs/event-0.1.md)).
- Seeded property tests, `std.sys.MemFs`/fixed clock/`Tasks.Deterministic` probes, and `pkg/verify` finite session-lifecycle model with planted-transition detection.
- Evidence: [AR-B01 capability matrix](../../docs/vnext/blood/AR-B01-capability-matrix.md).

## Build (Windows x86-64, pinned toolchain)

```powershell
powershell -File experimental/blood/scripts/build.ps1
```

The script dot-sources the workspace-local `env.ps1` (`C:\Users\adame\Desktop\blood\local-tools` by default, overridable via `-BloodHome`) and runs `blood check --offline --read-only-store`, `blood test --offline --read-only-store`, `blood lint`, `blood build --offline --read-only-store -o dist/agent-ready-blood.exe`, `doctor`, and `probe`. It does not modify system PATH or move caches.

```powershell
# Deterministic normalization demo
cmd /c 'experimental\blood\dist\agent-ready-blood.exe normalize < experimental\blood\tests\fixtures\canonical-input.ndjson'
```

## Limitations

Windows 0.x support is experimental upstream; `std.crypto.sha256` is unaudited pre-alpha and used only for content digests, not authentication. The core has no network, LLM, host process, or host filesystem capability. Linux/macOS are untested. See the [capability matrix](../../docs/vnext/blood/AR-B01-capability-matrix.md) for `verified`, `experimental`, `gap`, and `unsupported` entries with exact probe commands.
