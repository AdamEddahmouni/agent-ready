# Quickstart — Agent-Ready Blood native preview (offline)

Experimental preview only. Not part of the stable npm `agent-ready` package; no API keys, network, model calls, or global installation required.

## Prerequisites (qualified host)

- Windows x86-64 (experimental in Blood 0.x), Blood `0.0.26 (#2be6ca2d)` installed in a workspace-local toolchain with `env.ps1`, and isolated LLVM 23.1.7 (`clang.exe`, `lld-link.exe`).
- Pinned first-party `verify` package from `package.lock` cached locally for offline builds.
- ~80 GiB free C: drive observed on the qualification host; no `D:` drive required.

See [RELEASE-QUALIFICATION.md](../RELEASE-QUALIFICATION.md) for hashes and exact pins.

## Build and check

```powershell
powershell -File experimental/blood/scripts/build.ps1
```

Runs `blood check`, `blood test`, `blood lint`, and `blood build` with `--offline --read-only-store`, then `doctor` and `probe`. No system PATH or cache modification.

## Zero-agent hello fixture

```powershell
# Deterministic canonical normalization (no LLM, no network)
cmd /c 'experimental\blood\dist\agent-ready-blood.exe normalize < experimental\blood\tests\fixtures\canonical-input.ndjson'

# Record a synthetic sealed bundle with a planted secret canary in source events
experimental\blood\dist\agent-ready-blood.exe record demo --output <bundle-dir>
experimental\blood\dist\agent-ready-blood.exe bundle inspect <bundle-dir>

# Strict offline replay (no LLM, no host tool execution)
experimental\blood\dist\agent-ready-blood.exe replay <bundle-dir>

# Reproduce a planted failure and an inconclusive evidence case
experimental\blood\dist\agent-ready-blood.exe simulate protected-path-write
experimental\blood\dist\agent-ready-blood.exe simulate redacted-payload

# Capture-gated verification and unsigned receipt recomputation
experimental\blood\dist\agent-ready-blood.exe verify <bundle-dir> --receipt-out receipt.json
experimental\blood\dist\agent-ready-blood.exe receipt verify receipt.json --bundle <bundle-dir>
```

`verify` returns exit `3` (`INCONCLUSIVE`) on capture-level-0 synthetic evidence because enforcement clauses require event-level mediated or independent filesystem observation. `receipt verify` returns exit `3` with `"receipt_integrity":"PASS"` and `"assurance_verdict":"INCONCLUSIVE"`, distinguishing receipt integrity from the assurance outcome.

## Inspect the compatibility corpus

`compatibility/assurance/v0/` contains byte-exact golden vectors, a sealed demo bundle, and expected verdicts for cross-language conformance testing without importing Blood internals.

## Clean-room reproduction

```powershell
powershell -File experimental/blood/scripts/cleanroom.ps1
```

Copies only qualified files into an isolated temp directory, rebuilds offline, and checks every digest, verdict, determinism repeat, and secret canary against the corpus.

## Uninstall

Delete the copied `experimental/blood/` directory and its `dist/` output. No global binaries, PATH entries, caches, or configuration are modified.
