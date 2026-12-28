# ADR-0056: Pin the Blood toolchain and qualify capabilities with runnable probes

## Status

Proposed (AR-B00/AR-B01; roadmap decisions D09/D11)

## Context

Blood is pre-alpha with a rapid release cadence, experimental Windows x86-64 support in 0.x, ownership-checker gaps, and unaudited cryptography/TLS. On this host, `blood` is not on the system PATH; an isolated release installation exists at `C:\Users\adame\Desktop\blood\local-tools\blood-toolchain` (`blood 0.0.26 (#2be6ca2d, store vintage #33f2e756)`, archive SHA-256 `99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb`, std-store `std-store-0.0.26-99ce75448415`), with isolated LLVM 23.1.7 (`clang.exe`, `lld-link.exe`) and an environment activator `local-tools\env.ps1` that does not modify user PATH. The local upstream checkout at `489df473eee788008757acdb948ff38885c13e85` is newer than the installed release binary; `pwsh` 7 is absent and only `C:` exists (~80 GiB free, no `D:` drive).

Writing code against guessed syntax or current `dev` APIs would produce non-reproducible results and would risk silently relying on unqualified primitives (`needs`/`provide`, `std.sys.MemFs`, seeded `std.Tape`, `pkg/verify`, digest providers, process wrappers).

## Alternatives

1. **Use whatever `blood` release is on PATH or track `dev` HEAD.** Rejected: no `blood` on PATH; HEAD drift from the installed binary; no reproducibility.
2. **Install a global compiler or move global caches.** Rejected: requires user approval for system configuration and storage changes; unnecessary because an isolated workspace-local toolchain already exists.
3. **Pin the installed release toolchain, qualify APIs with minimal runnable probes, and record a capability matrix.** Selected.

## Decision

- Pin the compiler banner (`0.0.26`, `#2be6ca2d`), archive SHA-256, std-store vintage, LLVM/clang version, host OS/architecture, and local cache path in `docs/vnext/blood/AR-B00-baseline-evidence.md` and in reproducible native build scripts. Do not assume upstream HEAD matches the release binary.
- Activate the toolchain via explicit paths or by dot-sourcing the workspace-local `env.ps1`; never require installation into system PATH or moving caches.
- Before using any Blood API, prove it with a minimal runnable `.blood` probe using the pinned compiler, and record a capability matrix with `verified`, `gap`, `experimental`, and `unsupported` states citing the exact probe and command output.
- Probes must cover: CLI args/stdin/stdout, JSON parse/encode and canonical bytes, `std.sys.MemFs` and host FS, logical clock and seeded randomness/`std.Tape`, deterministic tasks, property tests with seed replay, `pkg/verify` finite-model checking, byte-stream framing, process/host helper boundary, digest provider, `needs`/`provide` service substitution, and fresh-process reproducibility.
- All core test/build commands must pass with external connectivity disabled or provably unused; report Windows as experimental until repeated offline probes demonstrate support. Linux/macOS qualification is claimed only on hosts actually tested.
- Upstream friction is recorded in a minimal independent repro ledger with exact pins. Public upstream issues or PRs require explicit maintainer approval; the upstream checkout remains unmodified.

## Consequences

- Builds and verification are reproducible on this host with a documented, non-system-modifying setup.
- Toolchain upgrades become explicit, testable events with a conformance check rather than silent drift.
- Some capabilities may be `unsupported` or `experimental` on Windows 0.0.26; the design must fail closed and document limits instead of hiding them behind compatibility glue or unaudited crypto.
- The pinned release will eventually age; upgrading requires re-running the probe matrix and recording measured differences.

## Reconsideration trigger

Revisit on any Blood compiler/std-store upgrade, on a change to the upstream checkout used for documentation, when moving to a new host OS/architecture, or when a capability probe changes state.
