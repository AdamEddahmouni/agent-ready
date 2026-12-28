# ADR-0054: Add a contained Blood-native experimental assurance core without altering the v1 line

## Status

Proposed (AR-B00; maintainer decision D01/D02/D03 — implementation begins in a contained experimental subtree behind a separate executable name)

## Context

The [Blood Master Roadmap](../vnext/blood/AGENT-READY-BLOOD-MASTER-ROADMAP.md) calls for a vendor-neutral flight recorder and deterministic verification engine for autonomous coding agents, implemented natively in Blood. The shipped Agent-Ready project (`0.7.0`) is a stable TypeScript CLI with a frozen v1 contract, eleven frozen v1 commands plus `discover`/`twin`, 78 diagnostic codes, versioned adapter-output corpora, a reusable GitHub Action, and an npm package.

[ADR-0042](0042-v1-freeze-and-parallel-vnext-surface.md) freezes the v1 public shape and forbids an ad hoc monorepo conversion or workspace split. [ADR-0043](0043-core-posture-and-integration-quarantine.md) requires a permanent offline, no-network, no-LLM, API-key-free deterministic core and quarantines integrations behind one-way dependencies and separate ADRs. [ADR-0041](0041-vnext-autonomous-software-evolution.md) establishes that proposal authority is not certification authority.

Blood itself is pre-alpha: upstream warns of ownership-checker gaps and unaudited cryptography/TLS; Windows x86-64 support is experimental in 0.x. The installed compiler (`0.0.26`) and the local upstream checkout (`489df473e`) are not identical revisions. A wholesale rewrite of working TypeScript would put the frozen contract, CI, and adopters at unjustified risk, while a TypeScript-only implementation would fail the roadmap's explicit requirement for a genuinely Blood-native core.

## Alternatives

1. **Full TypeScript rewrite of Agent-Ready as the assurance engine.** Rejected: violates the roadmap's Blood-native substrate requirement and risks the frozen v1 surface.
2. **Separate new GitHub repository or npm workspace/monorepo conversion.** Rejected for now: ADR-0042 forbids silent restructuring, and a separate repository fragments governance, compatibility corpora, and release evidence before the first working slice exists.
3. **A thin Blood example that shells out to the TypeScript CLI.** Rejected: would not be a native core and would blur the producer/verifier boundary.
4. **Contained experimental Blood package inside this repository with a distinct executable name and independently versioned formats.** Selected.

## Decision

- Add a contained experimental subtree `experimental/blood/` (native package, probes, offline demo, and tests) plus `docs/vnext/blood/` (specifications, evidence packs, registers). Do not modify `src/`, `schemas/v1/`, `pnpm-workspace.yaml`, `package.json` dependencies, `action.yml`, or existing golden fixtures to host it.
- Expose the experimental native entrypoint as a separate binary name (`agent-ready-blood` proposed; limited to implemented commands with help and a stable exit contract). Existing `agent-ready` resolution on Windows and npm installations is untouched.
- Keep the deterministic core permanently offline: no sockets, no LLM invocation, no API keys, no ambient credentials, no network-capable dependency. Networked adapters, MCP transports, telemetry, and deployment hooks live only in a separately named quarantined integration layer with one-way dependencies and their own ADRs.
- Treat Blood as an implementation substrate, not the public protocol: all wire formats (events, journals, bundles, scenarios, receipts) are language-independent, versioned, and specified with canonical encoding vectors shared with TypeScript where useful.
- Do not rely on Blood's unaudited crypto/TLS for production security. Use verified host or library primitives behind a narrow, reviewable boundary; any signing or cryptographic provenance requires a separate security ADR and audited tooling.
- Pin compiler release, std-store hash, upstream source commit, and cache configuration; qualify each host by runnable probes before making platform claims. Windows remains experimental until demonstrated.
- No automatic publication, tag, npm `latest` change, or protected branch mutation from this workstream.

## Consequences

- The frozen v1 surface, existing conformance corpora, and all legacy CI gates remain independently verifiable on every change.
- The experimental core can fail, be removed, or be replaced without destabilizing the shipped product.
- Two documentation surfaces coexist: users must be told which executable and format version a command belongs to, and the README/docs boundary must be explicit.
- Native build reproducibility depends on a pinned Blood toolchain and host LLVM/clang; Linux/macOS portability cannot be inferred from Windows probes.

## Reconsideration trigger

Revisit when a working offline vertical slice (recorder → strict replay → verification) is independently reproduced, when Blood's Windows support or crypto/ownership guarantees are qualified by upstream, or when maintainer-approved adoption justifies a workspace split or a separate repository.
