# Architecture Decision Records

This directory records consequential technical decisions made through Phase 10 and Path A
of Agent-Ready, in lightweight MADR-style format
(context, alternatives, decision, consequences, reconsideration trigger).

An ADR is warranted for a decision that is hard to reverse, affects the
public contract or CLI surface, or would otherwise not be obvious to a
new contributor reading the code. Trivial formatting or naming choices do
not need one — see `GOVERNANCE.md` for the full criteria.

| ADR                                                                 | Title                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [0001](0001-runtime-and-distribution.md)                            | Runtime, module format, and package shape                                |
| [0002](0002-json-schema-design.md)                                  | JSON Schema draft, identity, and compatibility policy                    |
| [0003](0003-yaml-parsing-safety.md)                                 | YAML parser selection and safety configuration                           |
| [0004](0004-repository-and-contract-discovery.md)                   | Repository root and contract discovery                                   |
| [0005](0005-path-and-glob-semantics.md)                             | Path and glob semantics                                                  |
| [0006](0006-command-representation.md)                              | Command representation and safety boundary                               |
| [0007](0007-normalization-ordering.md)                              | Normalization ordering policy                                            |
| [0008](0008-diagnostics-and-exit-codes.md)                          | Diagnostic shape, error codes, and exit-code mapping                     |
| [0009](0009-pre-1.0-stability-policy.md)                            | Pre-1.0 stability and compatibility policy                               |
| [0010](0010-generate-write-boundary.md)                             | Write boundary for `agent-ready generate`                                |
| [0011](0011-adapter-rendering-design.md)                            | Adapter rendering and generated-content design                           |
| [0012](0012-cursor-copilot-gemini-output-format.md)                 | Cursor, Copilot, and Gemini adapter output format                        |
| [0013](0013-protected-path-enforcement-and-git-invocation.md)       | Protected-path enforcement and Git invocation                            |
| [0014](0014-verification-execution.md)                              | Verification execution and the command-execution trust boundary          |
| [0015](0015-verification-evidence-recording.md)                     | Verification evidence recording                                          |
| [0016](0016-reusable-ci-action.md)                                  | Reusable CI integration (GitHub composite action)                        |
| [0017](0017-adapter-output-markdown-escaping.md)                    | Adapter output Markdown escaping                                         |
| [0018](0018-versioned-adapter-output-compatibility.md)              | Versioned adapter output compatibility corpus                            |
| [0019](0019-phase-10-direction.md)                                  | Phase 10 direction: architecture and documentation drift                 |
| [0020](0020-instruction-source-link-analysis.md)                    | Instruction-source link analysis                                         |
| [0021](0021-cli-package-maturity-direction.md)                      | CLI/package maturity direction (Path A) and first command                |
| [0022](0022-agent-ready-schema-command.md)                          | `agent-ready schema` command (first Path A ship)                         |
| [0023](0023-agent-ready-doctor-command.md)                          | `agent-ready doctor` command (second Path A ship)                        |
| [0024](0024-agent-ready-explain-command.md)                         | `agent-ready explain` command (third Path A ship)                        |
| [0025](0025-agent-ready-init-command.md)                            | `agent-ready init` command (fourth and final Path A ship)                |
| [0026](0026-instructions-content-field.md)                          | Hand-authored `instructions.content` field                               |
| [0027](0027-npm-package-publication-strategy.md)                    | npm package publication and release strategy                             |
| [0028](0028-agent-ready-upgrade-command.md)                         | `agent-ready upgrade` safe contract modernization                        |
| [0029](0029-yaml-depth-guard.md)                                    | YAML nesting-depth guard                                                 |
| [0030](0030-immutable-github-action-pins.md)                        | Immutable GitHub Action dependency pins                                  |
| [0031](0031-instruction-source-size-cap.md)                         | Instruction-source analysis size cap                                     |
| [0032](0032-architecture-contract-block.md)                         | `architecture` contract block                                            |
| [0033](0033-agents-contract-block.md)                               | `agents` contract block                                                  |
| [0034](0034-structured-handoff-evidence.md)                         | Structured handoff evidence                                              |
| [0035](0035-per-command-timeout.md)                                 | Per-command verification timeout                                         |
| [0036](0036-verify-generate-preflight.md)                           | Generated-file drift preflight for verify                                |
| [0040](0040-release-and-version-taxonomy.md)                        | Release and version taxonomy                                             |
| [0041](0041-vnext-autonomous-software-evolution.md)                 | vNext direction: autonomous software evolution control plane             |
| [0042](0042-v1-freeze-and-parallel-vnext-surface.md)                | Freeze the v1 contract and CLI; add vNext as a parallel surface          |
| [0043](0043-core-posture-and-integration-quarantine.md)             | Deterministic-core posture and quarantined integrations                  |
| [0044](0044-repository-discovery-model.md)                          | Repository discovery model and its fact boundary                         |
| [0045](0045-package-and-workspace-discovery-semantics.md)           | Package and workspace discovery semantics                                |
| [0046](0046-command-and-verification-discovery-semantics.md)        | Command and verification discovery semantics                             |
| [0047](0047-provenance-carrying-repository-graph.md)                | Provenance-carrying repository graph semantics                           |
| [0048](0048-discovery-snapshot-stability-and-conformance.md)        | Discovery snapshot stability and conformance                             |
| [0049](0049-snapshot-build-and-bounded-query.md)                    | Snapshot build and bounded twin query                                    |
| [0050](0050-supersede-v07-analysis-roadmap.md)                      | Retire the unmerged v0.7 analysis roadmap (ADR-0037-0039)                |
| [0051](0051-defer-ci-api-discovery-from-format-1.md)                | Defer CI/API discovery from Discovery Snapshot Format 1                  |
| [0052](0052-phase-1-outcome.md)                                     | Phase 1 outcome and Phase 2 authorization (draft)                        |
| [0053](0053-repository-scope-documentation-analysis.md)             | Repository-scope documentation link analysis                             |
| [0054](0054-blood-native-experimental-assurance-core.md)            | Contained Blood-native experimental assurance core                       |
| [0055](0055-assurance-format-versioning-and-canonical-integrity.md) | Versioned language-independent assurance formats and canonical integrity |
| [0056](0056-blood-toolchain-pin-and-capability-qualification.md)    | Blood toolchain pin and capability qualification by probes               |
| [0057](0057-recorder-storage-capability-and-privacy-boundary.md)    | File-backed recorder journal, privacy boundary, and FS capability        |
| [0058](0058-passive-assurance-before-active-governance.md)          | Passive assurance before active evolution governance (proposed)          |

ADR-0037, ADR-0038 and ADR-0039 were accepted only on an unmerged branch and
are retired; they are superseded or deferred by [ADR-0050](0050-supersede-v07-analysis-roadmap.md)
and are intentionally absent from this directory.
