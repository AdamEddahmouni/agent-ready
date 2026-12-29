# Blood-native assurance workstream: dependency-aware register

Status: AR-B00 baseline plan (2026-12-28). Derived from the [Blood Master Roadmap](AGENT-READY-BLOOD-MASTER-ROADMAP.md) Ã‚Â§Ã‚Â§12Ã¯Â¿Â½14, 18Ã¯Â¿Â½19. Gates are executable evidence, not narrative claims; items move to `done` only when the stated commands and outputs are recorded in `docs/vnext/blood/evidence/`.

## Critical path

```
AR-B00 baseline + ADRs
  -> AR-B01 Blood probes + native foundation
    -> AR-B02 event protocol + recorder MVP (synthetic vertical slice)
      -> AR-B03 strict replay + simulated world
        -> AR-B04 verification engine v0 + receipts
          -> AR-B05 property tests, fault campaigns, bounded model checking
            -> AR-B06 offline experimental preview qualification
              -> AR-B07 adapters -> AR-B08 pilots -> AR-B09 benchmark lab
                -> AR-B10 transactions -> AR-B11 policy -> AR-B12+ governed evolution
```

Parallel lanes with frozen interfaces only: FND (foundation), EVT (event/protocol), REC (recorder), SIM (world/services), REP (replay), VER (verification), ROB (robustness), INT (integrations/quarantined), UX (CLI/reports), RSH (research), GOV (governance/control plane), OSS (documentation/release gates).

## Milestones and gates

| ID      | Scope                                                                     | Executable exit gate                                                                                                                                                                                                                              | Status                                                                                                                    |
| ------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| AR-B00  | Baseline, pins, ADRs, registers                                           | Clean install + all legacy gates green; exact pins and protection policy recorded; ADRs 0054Ã¯Â¿Â½0056 drafted                                                                                                                                    | done (PR #104 merged)                                                                                                     |
| AR-B01  | Blood feasibility and native foundation                                   | Real Blood binary consumes synthetic event and writes deterministic normalized output twice; seeded test reproduces failure; finite model detects planted invalid transition; network-free tests pass; capability matrix cites probes             | done (PR #105 merged; [matrix](AR-B01-capability-matrix.md))                                                              |
| AR-B02  | Recorder MVP, synthetic vertical slice                                    | Deterministic sample on clean install; sealed bundle independently reloads; 100k-event stress measured; corrupted/partial bundle rejected or explicitly incomplete; no secret canary in persisted/exported data; legacy gates unchanged           | done (PR #107 merged)                                                                                                     |
| AR-B03  | Strict replay and simulated world                                         | 20/20 repeated same-seed complete fixtures have identical canonical replay/verdict digests; planted mismatches stop at first divergence; offline strict run proves no real process/network/FS effects; incomplete evidence Ã¯Â¿Â½  `INCONCLUSIVE` | done (PR #107 merged)                                                                                                     |
| AR-B04  | Verification engine v0 / Proof Lab nucleus                                | Every supported rule Ã¯Â¿Â½ `PASS/FAIL/INCONCLUSIVE/ERROR` matrix; planted violations and missing coverage never falsely pass; receipt recomputation rejects changed candidate/policy/verifier; v1 output corpus byte-identical                   | done (PR #107 merged)                                                                                                     |
| AR-B05  | Property tests, fault campaigns, model checking                           | Ã¯Â¿Â½0Ã¯Â¿Â½1,000 deterministic seeds across core families plus bounded state exploration; minimized counterexample replay; mutant detection; report actual bounds, states, time and unexplored space                                            | done (PR #108 merged)                                                                                                     |
| AR-B06  | First public experimental offline release                                 | Clean-room install/replay on qualified host; no API keys; existing stable release intact; checksums/docs/limits accurate; packages/binaries only after approved procedure                                                                         | qualification done ([record](../../../experimental/blood/RELEASE-QUALIFICATION.md)); publication requires manual approval |
| AR-B07+ | Live adapters, pilots, benchmark lab, transactions, policy, arena, ledger | Per workstream ADRs and qualification gates from roadmap Ã‚Â§Ã‚Â§7Ã¯Â¿Â½11                                                                                                                                                                        | pending, gated                                                                                                            |

## Work packages (owner: principal engineer unless a subagent is explicitly assigned)

| Lane / ID        | Deliverable                                                                                                                                        | Depends on                         | Ownership boundary                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------- |
| F01              | Baseline evidence pack, pins, branch plan                                                                                                          | Ã¯Â¿Â½                             | `docs/vnext/blood/`, `docs/decisions/`                      |
| F02              | ADRs 0054Ã¯Â¿Â½0056, decision/risk/capability registers                                                                                            | F01                                | `docs/decisions/`, `docs/vnext/blood/`                      |
| F03              | Blood capability probes + offline build scripts                                                                                                    | F02                                | `experimental/blood/`                                       |
| F04              | Offline CI ladder (non-required experimental jobs)                                                                                                 | F03                                | `.github/workflows/` (additive only)                        |
| F05              | Core IDs, diagnostics, canonical codec, byte/time limits                                                                                           | F03                                | `experimental/blood/core/`                                  |
| F06              | Generic fixture producer + canonical golden vectors                                                                                                | F05                                | `experimental/blood/fixtures/`, `experimental/blood/tests/` |
| E01Ã¯Â¿Â½E07     | Event envelope, variants, canonical encoding, correlation/causality, version negotiation, compatibility vectors, origin/coverage                   | F05                                | `experimental/blood/core/`, `experimental/blood/specs/`     |
| R01Ã¯Â¿Â½R10     | Generic producer, append journal, CAS, manifests, crash recovery, redaction, quotas, import/export, index, inspection                              | E01Ã¯Â¿Â½E07                       | `experimental/blood/recorder/`                              |
| S01Ã¯Â¿Â½S09     | Clock, randomness, MemFs, scripted process/tool, approvals, scheduler, snapshots, stub API/model, fault schedules                                  | F05, E01Ã¯Â¿Â½E07                  | `experimental/blood/world/`                                 |
| P01Ã¯Â¿Â½P07     | Strict matcher, state reduction, causal ordering, digest compare, divergence, minimal fixture                                                      | REC, SIM                           | `experimental/blood/replay/`                                |
| V01Ã¯Â¿Â½V09     | Assertion semantics, coverage gating, v1 import, oracles, result reducer, receipts, independent recheck, CI gate                                   | REP                                | `experimental/blood/verify/`                                |
| Q01Ã¯Â¿Â½Q07     | Generators, shrink/repro, fault matrix, finite model, transition conformance, mutants, stress/offline gate                                         | SIM, REP, VER                      | `experimental/blood/tests/`                                 |
| I01Ã¯Â¿Â½I09     | Adapter handshake, generic fixture, OpenCode, Codex, Claude, Gemini, MCP stdio, qualification, SDK                                                 | VER + per-adapter ADRs             | `integrations/` (quarantined)                               |
| U01Ã¯Â¿Â½U06     | CLI JSON, reports, docs/installer, compare, TUI, native inspector                                                                                  | REC, REP, VER                      | `experimental/blood/cli/`, `docs/vnext/blood/`              |
| RSH B01Ã¯Â¿Â½B06 | Frozen tasks, independent oracle, experimental protocol, repeated offline, fresh-agent harness, report                                             | VER, ROB, INT (live)               | `research/`                                                 |
| G01Ã¯Â¿Â½G12     | Evolution, workspace, verifier custody, budget/cancel, constitution, grants, sandbox qualification, arena, ledger, staging, memory, reconciliation | RFC gates after practical verifier | `experimental/blood/transactions/`                          |
| O01Ã¯Â¿Â½O06     | Contribution policy, release gates, docs/compat, upstream blocker ledger, pilot recipes, external conformance                                      | continuous                         | `docs/vnext/blood/`                                         |

## Decision register (roadmap Ã‚Â§18; defaults now, approval boundaries remain)

| ID  | Default                                                                              | Approval boundary / current status                                                                                               |
| --- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| D01 | Preserve stable TypeScript v1; add Blood-native experimental core                    | ADR-0054 proposed; no rewrite                                                                                                    |
| D02 | Single repository contained experimental subtree; separate native artifact           | ADR-0054 proposed; no monorepo conversion                                                                                        |
| D03 | Offline no-LLM/no-network core; opt-in isolated integrations                         | ADR-0043 permanent constraint; ADR-0054/0056 enforce                                                                             |
| D04 | Metadata-first capture, selected redacted payloads, local storage                    | Full payload capture needs consent, threat model, retention                                                                      |
| D05 | Canonical JSON/NDJSON + file CAS initially                                           | ADR-0055 proposed; binary/DB only after benchmark justification                                                                  |
| D06 | Unsigned locally verifiable integrity first                                          | ADR-0055 proposed; signing needs audited tooling + security ADR                                                                  |
| D07 | Generic fixture first; OpenCode first live if qualified                              | Adapter capability docs must be audited before claims                                                                            |
| D08 | No live agent/paid model calls unless explicitly authorized                          | Enforced; zero API keys in core                                                                                                  |
| D09 | OS isolation qualification before enforcement; Windows experimental                  | ADR-0056 proposed; Linux/macOS only if tested                                                                                    |
| D10 | Risk-tiered assurance + explicit `INCONCLUSIVE`                                      | ADR-0055 proposed; no opaque trust score                                                                                         |
| D11 | No public issues/PRs/tags/releases/global config/production actions without approval | User objective authorizes commits/push/PRs/merge in this repository; publication/upstream filing still require explicit approval |
| D12 | Pilot real repos separately; read-only DevGrid integration and evidence pointers     | Separate project authorization required                                                                                          |
| D13 | Early recorder/replay + Proof Lab before active governance                           | Reconciling ADR required before Phase 2 control-plane work                                                                       |
| D14 | Conventional commits aligned with existing signed/protected rules                    | Existing signing and protection win                                                                                              |

## Risk register

| ID   | Risk                                                           | Status | Controls                                                                  |
| ---- | -------------------------------------------------------------- | ------ | ------------------------------------------------------------------------- |
| R-01 | Blood pre-alpha, Windows experimental, ownership/crypto gaps   | open   | Pin toolchain; probes; no production security claims; no unaudited crypto |
| R-02 | Compiler release 0.0.26 Ã¯Â¿Â½0Ã¯Â¿Â½ upstream dev `489df473e` | open   | Pin both; probe installed release; no dev-API assumptions                 |
| R-03 | `blood` absent from PATH; `pwsh` 7 missing                     | open   | Workspace-local `env.ps1`; explicit binary paths                          |
| R-04 | 8 required CI checks + signed commits on `main`                | open   | SSH-signed commits; PR validation; no bypass                              |
| R-05 | vNext docs vs v0.7.0 status drift                              | open   | Baseline evidence authoritative; do not edit historical ADRs silently     |
| R-06 | Secret retention and hostile event/archive inputs              | open   | Redaction before persistence; quotas; canary tests; safe import           |

## Upstream Blood blocker ledger

No upstream defects claimed at AR-B00. Entries are created only after a minimal independent repro on the pinned compiler and upstream checkout, with exact commands, platform, owner package, severity, and workaround deletion trigger. Public upstream issue/PR filing requires explicit maintainer approval.

## Independent review and remediation

- First independent read-only audit confirmed 3 critical, 5 high, and several medium defects in the initial B02Ã¢â‚¬â€œB06 implementation (manifest capture-level auto-PASS, forged receipt bodies, secret canaries in free-text allowlist, lax event validation, manifest-free replay PASS, causal self-cycles, ignored CLI flags, and more). All confirmed defects were fixed with regression tests in PR #111; see [AR-B04](AR-B04-verification-evidence.md) and HANDOFF.md.
- Second independent review of the remediated implementation verifies fixes and checks for regressions; its findings are recorded in HANDOFF.md.
- AR-B09 offline evaluator ([report](../../../research/assurance/offline-evaluation-report.json)), frozen corpus dataset, and independent TypeScript conformance shim are implemented with CI gates; live comparators and fresh-agent harness remain gated on D08 (#115).
- Next milestone issues: #113 (AR-B07 adapter), #114 (AR-B08 MCP/DevGrid), #115 (AR-B09 live benchmark), #116 (AR-B10 transactions), #117 (AR-B11 policy/constitution).

## Evidence index

- [AR-B00 baseline evidence](AR-B00-baseline-evidence.md)
- [ADR-0054](../../decisions/0054-blood-native-experimental-assurance-core.md)
- [ADR-0055](../../decisions/0055-assurance-format-versioning-and-canonical-integrity.md)
- [ADR-0056](../../decisions/0056-blood-toolchain-pin-and-capability-qualification.md)
- [ADR-0057](../../decisions/0057-recorder-storage-capability-and-privacy-boundary.md)
- [AR-B01 capability matrix](AR-B01-capability-matrix.md)
- [AR-B02 recorder evidence](AR-B02-recorder-evidence.md)
- [AR-B03 replay evidence](AR-B03-replay-evidence.md)
- [AR-B04 verification evidence](AR-B04-verification-evidence.md)
- [AR-B05 robustness evidence](AR-B05-robustness-evidence.md)
- [AR-B06 release qualification](../../../experimental/blood/RELEASE-QUALIFICATION.md)
