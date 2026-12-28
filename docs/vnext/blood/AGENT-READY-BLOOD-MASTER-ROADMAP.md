# Agent-Ready: Blood-native Agent Assurance & Autonomous Software Evolution

**Master revamp and expansion roadmap — proposal, December 28, 2026**

**Owner:** Adam Eddahmouni · **Repository:** `AdamEddahmouni/agent-ready` · **License baseline:** Apache-2.0 · **Status:** planning, not implemented or approved for release

> **Define intent. Bound authority. Record reality. Reproduce failures. Verify independently. Evolve safely.**

## 1. Executive decision

Agent-Ready should evolve from a repository-contract standard into open, local-first infrastructure for trustworthy autonomous agents. The two immediate flagship products are **Agent-Ready Recorder**, a vendor-neutral flight recorder, and **Agent-Ready Verify**, a deterministic agent verification engine implemented natively in Blood. They share a single event model, artifact store, replay runtime, policy semantics, and evidence format. This is an implementation pathway for the existing autonomous-software-evolution thesis, not a separate competing project, unrelated logging framework, or wholesale rewrite of working TypeScript.

The important differentiator is **evidence-backed assurance**, not a nicer terminal transcript and not an agent that claims to be correct. An external agent proposes and acts within observable and, where possible, enforced boundaries. A separate trusted component establishes precisely which properties were checked, against what inputs and authority, with what result, and which observations were unavailable. The recorder supplies the evidence; replay makes observed failures reproducible; simulation, property tests, model checking, and independent oracles raise assurance; the existing Agent-Ready contract supplies intent; later transactions and the Evolution Kernel turn that foundation into governed autonomous evolution.

**Recommendation:** lead with the recorder + replay + policy checker as one narrow vertical slice, build the deterministic laboratory immediately afterward, qualify live adapters without weakening isolation, and only then expand into orchestration, custody, risk-tiered receipts, and long-horizon software evolution. The public npm package and v1 schema continue operating as before. A separate experimental Blood-native executable is proposed until compatibility and distribution are established. A native core is the goal, not simply an npm application that shells out to a token Blood example.

### What the complete platform should eventually answer

1. What objective, repo revision, test criteria, and policy governed this agent run?
2. Who delegated authority to whom, when, and with what limits and expiry?
3. What tool calls, subprocesses, file mutations, agent messages, approvals, and external effects were actually observed? What was not observable?
4. Can the exact captured interaction be deterministically replayed without asking an LLM or contacting real services?
5. Can we run the same protocol or orchestration logic in a controlled world while introducing failures, reordered events, expired grants, and adversarial content?
6. Did the candidate satisfy independently fixed requirements, and are the claims linked to the exact revision and verifier?
7. Can a maintainer compare agents, models, prompts, and policies fairly rather than judging one lucky run?
8. What failed, where was the first consequential divergence, and what minimal artifact reproduces it?
9. Can a downstream system accept a machine-checkable receipt without trusting the producer's prose?
10. Can the same mechanism support local changes, CI, multi-agent workflows, staging, and ultimately safe software evolution without giving agents ambient authority?

## 2. Baseline and compatibility obligations

### Evidence inspected for this proposal

- Agent-Ready GitHub `main`: `README.md`, `package.json`, `VISION.md`, `docs/vnext/RFC-0001-autonomous-software-evolution.md`, `docs/vnext/LANDSCAPE.md`, `docs/security/threat-model-vnext.md`, `docs/decisions/0042-v1-freeze-and-parallel-vnext-surface.md`, `docs/decisions/0043-core-posture-and-integration-quarantine.md`, `GOVERNANCE.md`, `CONTRIBUTING.md`, and `ROADMAP.md` (relevant sections).
- Manifest declares version `0.7.0`, Node >=20, pnpm 10, TypeScript, AJV/YAML/Commander, Vitest, exported schema and public API. Existing README describes twelve commands including `discover`, plus experimental `twin build`/`twin query`; its older descriptions mention eleven frozen v1 commands. It reports 1,162 tests across 81 files, not freshly executed for this plan. DevGrid's index found 591 tracked files, 98 test files, 172 docs, and 5,278 extracted symbols, but explicitly lacks independently verified implementation status. These are different sources and counts, not a new test result.
- DevGrid found the remote repo but no matching registered local project. No local Agent-Ready test suite was run in preparing this proposal. Fresh clone/commit-pin/baseline qualification is Phase 0.
- Local Blood upstream checkout: `C:\Users\adame\Desktop\blood\upstream\blood`, remote `https://github.com/anomalyco/blood.git`, commit `489df473eee788008757acdb948ff38885c13e85` on `dev` at inspection. README and upstream AGENTS.md describe native/Wasm compilation, `needs`/`provide` service substitution, `std.sys.MemFs`, seeded `std.Tape` property tests with replay/shrinking, `std.tasks.Tasks.Deterministic`, and the `pkg/verify` finite-model tooling. Exact package APIs and compatible compiler release must be verified with runnable probes before use.

### Do not lose what already works

| Existing surface                                                                                                  | Decision                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `agent-ready.yaml` v1, JSON Schema, normalization, diagnostics                                                    | Freeze as specified by ADR-0042; ingest it read-only. Do not put flight-recorder fields into the v1 contract.                                                        |
| `validate`, `inspect`, `generate`, `check`, `analyze`, `schema`, `doctor`, `explain`, `init`, `upgrade`, `verify` | Preserve names, flags, exit codes, JSON, API and behavior, including opt-in command execution.                                                                       |
| `discover`, experimental Twin commands                                                                            | Keep operational. Feed their structured, source-linked output into new sessions and scenarios rather than rebuild discovery from scratch.                            |
| Adapter output corpora, GitHub Action, npm package and release history                                            | Maintain independently; require existing conformance and package-smoke gates.                                                                                        |
| Existing structured handoff/verification result                                                                   | Import into new evidence model as legacy evidence with explicit provenance and limitations. Do not silently promote self-reported claims to independent proof.       |
| RFC-0001 Evolution, Constitution, Twin, Change Transaction, Proof Lab, Ledger                                     | Implement progressively using recorder, deterministic laboratory, and evidence receipts as enabling primitives.                                                      |
| ADR-0043                                                                                                          | Permanent offline, no-network, no-model, API-key-free deterministic core; quarantined opt-in adapters with one-way dependencies, separate ADRs and offline fallback. |
| ADR-0042 repository structure constraint                                                                          | Begin in a contained experimental subtree only after maintainer approval. No silent monorepo conversion, workspace split, or package reorganization.                 |

### Blood is the implementation substrate, not the public protocol

Blood is early pre-alpha and explicitly warns of ownership-checker gaps and unaudited cryptography/TLS; Windows support is experimental. A rapid compiler release cadence is a real dependency risk. Do not market this as a production security boundary merely because it compiles or has service injection. Pin compiler/stdlib/package versions and source hashes; test host support, reproducibility, and upgrade cost. Use verified implementations of cryptographic primitives and OS isolation mechanisms behind reviewable boundaries, not Blood's unaudited crypto/TLS for production security; any necessary trusted helper must be named and minimal, never a second hidden implementation of the verifier. Experiments remain non-production until qualified. The normative protocol must be language-independent, so other implementations can conform later.

## 3. Product architecture and identities

Keep **Agent-Ready** as the project brand. Proposed module/product names are descriptive, subject to ADR review; do not create eight repositories merely to establish branding.

| Capability                        | Product/component                    | Why it exists                                                                                 |
| --------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------- |
| Recognize and describe repository | Agent-Ready Contract + Discover/Twin | Stable intent, rules, commands, architecture and evidence-based context.                      |
| Collect structured events         | Recorder                             | Flight data with explicit observer trust and coverage.                                        |
| Content-address artifacts         | Evidence Store                       | Immutable identity of captured blobs, manifests, diffs and results.                           |
| Reconstruct recorded behavior     | Replay                               | Deterministic transcript/tool interaction replay, not automatic real-world re-execution.      |
| Emulate controlled environments   | Simulator                            | Reproducible files, clocks, APIs, processes, models, network responses and faults.            |
| Evaluate rules and capabilities   | Policy                               | Explicit decisions, approval tracking, scope/budget constraints, explainable findings.        |
| Validate behavior and outcome     | Verify / Proof Lab                   | Deterministic assertions, property tests, bounded model checks, external independent oracles. |
| Compare models and workflows      | Regression / Evaluation              | Same frozen tasks, evidence-qualified comparisons and performance statistics.                 |
| Prepare and certify change        | Evolution Kernel                     | Isolated transactions, candidate state, independent evidence and lifecycle.                   |
| Explore evidence                  | Inspector                            | Terminal reports, CLI queries, optional local timeline UI and evidence export.                |

```
          Human intent / Agent-Ready contract / acceptance criteria
                               |
                   Transaction + delegated scope  [later]
                               |
    Claude Code | Codex | OpenCode | Gemini | SDKs | local agents
                               |
          Opt-in adapters / wrappers / mediated tool boundary
                               |
              observation + decisions + coverage metadata
                               |
    +-----------------------------------------------------------+
    | BLOOD-NATIVE OFFLINE CORE                                 |
    | event validation -> journal -> artifact refs -> replay    |
    | deterministic world -> rule evaluation -> verification    |
    | bounded exploration -> findings -> receipt construction   |
    +-----------------------------------------------------------+
            |                      |                    |
       Inspector             CI / proof gate        causal ledger
            |                      |                    |
       sanitized bundle       independent judge       outcome facts
```

**Dependency rule:** domain types -> codec/canonical digest -> journal/artifacts -> replay/world -> policy/assertions -> verifier/receipts. UI, native host bridge, adapters, Git/CI, MCP transports, agent/model invokers, database/index and telemetry exporters consume the engine; the engine does not import them. Keep pure state reducers separate from services. Cross-process boundaries use a bounded, validated, versioned data protocol. Native adapters may produce events or observe actions; they may not unilaterally bless findings or issue trusted verification.

### Proposed source ownership (illustrative, not an approved restructure)

```text
src/                                 # existing TypeScript; keep intact
schemas/v1/                          # frozen
experimental/blood/                 # proposed isolated Blood package
  package.blood                     # exact syntax/version validated in spike
  core/                             # domain IDs, diagnostics, canonical codec
  evidence/                         # manifests, blobs, validation, journal
  recorder/                         # ingestion, framing, coverage, redaction
  replay/                           # cursor, matchers, strict divergence
  world/                            # service contracts + in-memory implementations
  policy/                           # deterministic decision and approval semantics
  verify/                           # assertions, suites, reports, oracles
  model/                            # executable finite transition models
  transactions/                     # later: lifecycle and candidate transitions
  cli/                              # experimental native command entrypoint
  tests/                            # unit, seeded, golden, adversarial, regression
integrations/                       # proposed only when real adapters justify it
  agent-adapters/                    # small versioned shims
  mcp/                              # separate stdio server/proxy; network opt-in later
  os/                               # process isolation/host helpers (separate trust)
  ci/                               # receipt consumer and independent verification
specs/agent-assurance/               # draft versioned, implementation-aligned formats
compatibility/assurance/             # cross-agent/cross-implementation corpus
research/                            # protocols, frozen datasets, analysis
docs/vnext/                          # RFC/ADRs, architecture, risks, roadmap
```

Use the smallest package tree that supports the next working feature. Decide naming/layout in an ADR after inspecting actual repository conventions; avoid speculative placeholders and empty modules. For package APIs, follow Blood's current style and visibility conventions; prove an interface has multiple real consumers before generalizing it.

## 4. Defining determinism and verification honestly

External LLMs, operating systems, servers, real time, tool versions, and concurrent processes need not behave deterministically. An observed trajectory is not the model's hidden reasoning. A trace can be accurate within its capture channel and still incomplete. Separate modes in the implementation, docs, and reports; never collapse them into one vague replay badge.

| Mode                             |                                     Runs a new LLM? |                                                  Calls real side-effecting tools? | Claim                                                                                                                           |
| -------------------------------- | --------------------------------------------------: | --------------------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------- |
| Inspect/validate                 |                                                  No |                                                                                No | Event schema, journal, artifact integrity, coverage, source provenance, lifecycle consistency.                                  |
| Strict recorded replay           |                                                  No |                                                                                No | Same normalized captured calls/results, within declared ordering and replayable inputs. Stops at first mismatch or gap.         |
| Controlled execution replay      |                       No by default; scripted model | No, unless a dedicated separately authorized hermetic fixture requires local work | Replays orchestration/adapter behavior against simulated services and deterministic scheduler.                                  |
| Counterfactual simulation        |               Scripted or separately opted-in model |                                                                                No | Tests alternative assumptions or injected outcomes; not a claim about what historically happened.                               |
| Fresh agent/model regression     | Yes, via explicitly enabled quarantined integration |                              Sandbox/fixture only unless independently authorized | Empirical success, variance, policies, cost and reliability across newly generated trajectories; not bit-exact reproducibility. |
| Bounded model checking           |                                                  No |                                                                                No | Invariants hold for the enumerated abstract state space and stated bounds; cannot claim an arbitrary LLM is proven correct.     |
| Independent outcome verification |                                   No required model |                                       Authorized isolated verifier, usually local | Named acceptance checks passed on exact candidate and fixed verifier inputs; correctness only for checked properties.           |

**Assurance outcome taxonomy:** `PASS` (all applicable required checks proved within their scope), `FAIL`, `INCONCLUSIVE` (missing observation, redacted value, unknown tool, insufficient oracle), `ERROR` (engine/infra/config failure), `SKIPPED` (explicit non-applicable check), `CANCELLED`. An overall result must never report a passing assurance gate if a required item is inconclusive, skipped without authorization, failed, or has invalid evidence. Keep capture completeness, evidence integrity, enforcement, assurance level, and outcome correctness separate dimensions. Do not invent a single opaque trust score.

## 5. Pillar I — Agent flight recorder

### 5.1 Capture surfaces and adapter contracts

Capture what the official interfaces actually expose; adapters declare availability by agent and version. Before implementing integrations, inspect current official hook/SDK/event documentation, license and terms; save sanitized fixtures, pin supported ranges, and prove with tests. Do not assume all agents expose the same data, read private internal state, instrument proprietary black boxes, extract credentials, bypass sandbox restrictions or reconstruct private reasoning. Vendor capability changes must yield an explicit `unsupported`/`partial` state, not a fake full recording.

| Agent/integration                               | Initial approach                                                                                                          | What must be measured before claims                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Generic stdin/JSON event API                    | Documented stream + process wrapper for an owned fixture                                                                  | Exact lifecycle/call result boundary, malformed input, crash and cancellation. Must be the first reproducible adapter.      |
| OpenCode                                        | Prefer supported CLI/SDK event interface and official extension boundaries; public framework is a natural early reference | Event identity, public tool lifecycle, concurrent/subagent events, cancellation, resume, version deltas.                    |
| Claude Code                                     | Official hooks/structured output/SDK where supported                                                                      | Tool coverage, approval visibility, external subprocess effects, on-event failures, interactive vs noninteractive behavior. |
| Codex                                           | Documented structured CLI or app-server/SDK events where supported                                                        | Item lifecycle, tool/result correlation, subprocess effects, approvals, remote/cloud vs local visibility.                   |
| Gemini CLI                                      | Official hooks or machine-readable output as available                                                                    | Tool identity, results, permissions, subprocess/child agent coverage and schema stability.                                  |
| Cursor, Windsurf, Copilot, other closed clients | Official extension/output interfaces only; passive import when necessary                                                  | No blanket promise of equivalence to mediated adapters.                                                                     |
| MCP clients/servers                             | Opt-in stdio proxy or owned fake server; preserve request/response/notification and capability semantics                  | Correlation, cancellation, streaming, pagination, errors, structured content, authorization, privacy, protocol revisions.   |
| Custom Python/JS/Go/Rust/Blood agents           | Stable event producers and language SDKs only when adoption warrants                                                      | Independent conformance, event schema, redaction, endpoint trust.                                                           |

Define adapter handshake fields: protocol version, agent type/build, adapter id/version, advertised capabilities, supported event kinds, observe/mediate mode, lifecycle guarantees, ordering/clock characteristics, capture configuration digest, supported platform, limitations, and unknown-event handling. An adapter must declare if it can see file writes, process launch/result, tool args/result, approvals, network, model metadata, token usage, originating actor, or subagent linkage. Track observed vs expected coverage and gaps; do not calculate completeness against unobservable total activity.

**Capture levels:** (0) imported transcript/self-report; (1) vendor-emitted structured observed events; (2) tool events observed at a controlled wrapper/proxy; (3) controlled local execution with independently checked filesystem/OS evidence and mediated relevant actions; (4) separately qualified isolated environment with independently verified boundaries. These are candidate classes, not magical trust rankings: a class is earned per property and scope, not assigned globally to an agent brand. Only verified mediation can claim blocking; passive recorder alerts cannot.

### 5.2 Event ontology (initial and later)

Stable envelope plus typed payloads. Start with 15–25 real event variants, then add observed types as tested use cases arise. Unknown event types must be either safely preserved and flagged as not interpreted (within negotiated extension rules) or reject in strict verification; never silently treat them as passed.

- Session: created, started, paused, resumed, completed, failed, cancelled, crashed, checkpoint, capture_gap, capability_manifest.
- Intent/authority: objective declared, policy loaded, scope granted/denied, approval requested/granted/denied/revoked/expired, budget allocated/exhausted, capability change.
- Agent: public agent message emitted when permitted, agent task assigned, model metadata (not hidden internals), child started/finished, handoff requested/accepted/rejected. Public outputs are data, not authoritative instructions.
- Tool: tool requested, policy evaluated, invocation started, partial output/chunk when available, result, fault, cancel/timeout, retry, unknown result. Correlation ID is stable; attempts have distinct IDs.
- Files/commands: file observed/read when exposed, mutation observed, artifact saved, process start/exit, before/after digest, diff reference, declared environment fingerprint, external-effect request/result. Do not record arbitrary secret file contents.
- Verification: check started/result, assertion result, policy violation, replay divergence, verifier identity, trace reduced, receipt created.
- Evolution: transaction opened/closed, checkpoint, candidate proposed, accepted/rejected, staged deployment/observed outcome/rollback events (later; not in first release).

Illustrative JSON event — draft, not a published schema:

```json
{
  "schema": "agent-ready.event/0.1",
  "session_id": "S-example",
  "event_id": "E-example-42",
  "sequence": 42,
  "source_sequence": 17,
  "actor_id": "agent:fixture",
  "observer_id": "adapter:fixture@0.1",
  "kind": "tool.completed",
  "correlation_id": "call-7",
  "causes": ["E-example-40"],
  "logical_time": 9,
  "observed_time": null,
  "origin": "mediated",
  "payload": {
    "tool": "fake.fs.write",
    "attempt": 1,
    "request_ref": "sha256:<content-digest>",
    "result_ref": "sha256:<content-digest>",
    "outcome": "succeeded"
  },
  "redaction": "metadata-only"
}
```

Specify canonical UTF-8 encoding, integers/timestamp representation, bounded lengths and nesting, path encoding, ID uniqueness/scoping, event variant required fields, version negotiation, canonical object key ordering and number semantics; reject ambiguous duplicate keys. Choose digest and serialization via ADR, include canonical vectors shared across Blood and TypeScript, and distinguish digest of canonical envelope from digest of raw payload blob. Use explicit logical and observed timestamps; wall-clock order is not causal order. `sequence` is recorder append order, not proof of concurrency ordering. Causal links, per-source sequence, parent-child spans and correlation IDs enable partial-order analysis. Preserve original observations separately if authorized; derived normalized events never overwrite source bytes or claim unavailable metadata.

### 5.3 Recording pipeline, storage, integrity and recovery

1. Read bounded messages from adapter; authenticate/identify source where supported; enforce framing, cardinality, backpressure, per-source limits, correlation and schema constraints.
2. Apply capture/privacy policy before persistence. Sanitize public reports, redact sensitive path/arg/env values, disable payload capture by default for sensitive tools. Do not write raw unredacted intermediate files by accident. Store redaction markers and resulting replay limitations. Never record all environment variables or all filesystem accesses indiscriminately.
3. Normalize and version event, store allowed payloads as content-addressed blobs, hash canonical bytes; append to journal with checked ordering and checksummed/hash-linked segment. Define behavior on missing blobs and partial reads.
4. Seal a session manifest: recorder version, coverage, source provenance, event count, final digest/root, artifact inventory, redaction profile, run status, schema versions, engine/compiler build, contract and policy digests, observed base/candidate revisions/environment/sensitivity.
5. Keep append-only logical record with crash-safe commit policy, atomic finalize per supported FS, durable sequence checkpoint, interrupted-tail detection and recovery, bounded buffering, flush/rotation, disk-full reporting and explicit gaps. Exactly-once semantics apply to committed journal events with duplicate detection; do not promise exactly-once external effects.
6. Query through optional disposable index; canonical journal is authoritative. Test rebuild and corrupted index. Start with JSONL/segmented files + CAS, not a heavyweight database. Evaluate Blood SQL implementation for optional indexing only after testing durability, concurrency, migration, and crash recovery; choose a proven external store if needed and justify.
7. Export a portable bundle and verify independently before import. No automatic execution on import; reject path traversal, unsafe links/archives, decompression bombs, unsupported encodings, ambiguous metadata, unbounded resource allocation, and hostile event content.

**Suggested bundle layout:** `manifest.json`, `events/000001.ndjson`, content-addressed `blobs/<algorithm>/<digest>`, `contracts/`, `policy/`, `environment/`, `findings/`, `receipts/`, `README`/reproduce instructions, and optional `index/` (rebuildable, never required for integrity). Export scopes distinguish metadata-only, selected sanitized payloads, and explicitly approved sensitive artifacts. No raw secret-containing bundles by default. Set storage quotas, retention and purge/export consent, and publish securely sanitized fixtures only. A hash chain detects some changes conditional on a trusted head; an attacker who rewrites an entire local journal can also rewrite its head. Do not call it immutable or tamper-proof without independent custody/signatures/anchor with verified keys; signed evidence proves attribution/integrity, not truth.

### 5.4 Inspector and performance analysis

First release: list sessions, show event sequence, filter by actor/tool/kind/outcome/correlation, display first relevant error or causal context, show contract/policy hashes, event gaps and redactions, export machine/human reports, compare two sessions. Later: terminal timeline > local UI. Timeline should have expandable tool call/result, parent-child spans, file diff, bounded payload preview, approval boundaries, violation markers, clock gaps, causal links, and divergence viewer. Native Blood UI can be an experimental dogfood project after the core CLI is proven; desktop UI must never become required for CI.

Metrics: wall duration as observed, logical duration, inter-event latency, per-tool invocation count, result/retry/error/timeout rates, verified test outcome, scoped mutations, denied operations, actual observed resource metrics, token/cost only from measured provider metadata or stated estimation. Use monotonic time where reliable; do not infer cost when absent. Normalize by task complexity and adapter coverage. Profile overhead with capture disabled vs metadata-only vs bounded payload mode. Initial planning targets: no lost accepted events on normal close; every known loss flagged; crash tail truncation never silently complete; ≤10% median overhead for a synthetic tool-heavy workload or transparently revise target; stream 100k events within a documented bounded memory envelope; demonstrate storage caps under huge/adversarial payloads. These are targets, not measured results.

## 6. Pillar II — Deterministic AI agent verification engine

### 6.1 Blood-native world and service substitution

Design pure state transitions and an explicit small world of injected services. Use Blood's actual `needs` and `provide` constructs rather than building a dynamic dependency-injection container. Validate current syntax/APIs with upstream shipped examples and the pinned compiler. Use `std.sys.MemFs`/clock/tasks when suitable; provide domain-specific fakes for agent tool semantics. No live host services in the offline verifier unless explicitly selected for a separately isolated external test.

| Service domain | Live boundary (outside deterministic core or explicit host wrapper) | Deterministic implementation                                               |
| -------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Clock          | Real monotonic/wall for recording                                   | Frozen logical clock; advance by schedule; expiry and timeout testing      |
| Randomness     | Approved entropy when required by host                              | Seeded `std.Tape` or verified PRNG; serialized replay seed                 |
| Filesystem     | Scoped host FS/isolated worktree, independent observation           | In-memory FS, case/path models, content digests, snapshots, quota/errors   |
| Process        | Controlled exec with argv + allowed capabilities                    | Scripted exit/result/stdout metadata/duration/cancellation                 |
| Tool transport | Quarantined MCP/CLI/SDK adapters                                    | Exact normalized recorded request matcher, scripted service table          |
| Model          | Opt-in external adapter or local model                              | Recorded public outputs and synthetic actor scripts, no model invocation   |
| API/network    | Explicit external adapter only                                      | Stub endpoints, expected requests, fake pagination/auth/errors, no sockets |
| Approval       | User/root system, authenticated independently                       | Scripted grant/deny/expiry/revoke with strict binding                      |
| Artifact store | File-backed bounded persistence                                     | Memory or isolated fixtures, corrupt/missing simulated blobs               |
| Scheduler      | Actual concurrency in live capture                                  | Deterministic scheduling, controlled interleavings, cancellations          |

Test service isolation structurally and dynamically. A replay mode that accidentally launches a real tool or contacts the network must fail closed. Confirm no network-capable dependency from pure core (ADR-0043), and run offline tests with external connectivity disabled. Define max steps, max world state, max event size, total time/bytes, and deterministic error semantics.

### 6.2 Strict replay algorithm

- Verify bundle, versions, policy and artifact digests; reject unsupported expectations or surface specific inconclusive conditions. Build immutable initial state and clock from fixture. Replay output cannot be promoted if source capture is incomplete for required checks.
- Match each requested operation by actor/context, normalized tool identity and revision, canonical args/digest, relevant world state and correlation/attempt. Do not use fuzzy matching or automatically normalize semantically meaningful differences. State explicitly which fields are volatile and why a comparator ignores them.
- Return exactly authorized stored outcome or modeled response; never substitute a guessed result. Advance deterministic state, enforce causal constraints, validate event lifecycle; compare produced versus expected trace/state digests and allowed alternative orderings when specified.
- On mismatch: stop at first divergence in strict mode; show expected/actual operation, paths to causally relevant evidence, prior checkpoint, world diff and diagnostic. A lenient analysis mode may continue for visualization but cannot produce a passing strict replay receipt.
- Track non-deterministic or unrecorded external effects, redactions, unavailable data and unsupported tools. Declare replayability per scenario and per assertion. Re-running an arbitrary shell command on the live machine is not replay and is never default.
- Support checkpoints and deterministic fast-forward later; export minimal fixture with engine/config versions, expected trace/state digest, and reproduced error. A reproducer should run offline in a clean clone without access to the original model.

### 6.3 Verification scenario format and oracle design

Propose a new independently versioned scenario spec, not `agent-ready.yaml` v1 changes. Keep format narrow until exercised. Prefer JSON with schema + readable YAML front-end only if parsing equivalence is proven; compile to a typed internal representation. Example (illustrative, non-shipping):

```yaml
version: agent-ready.scenario/0.1
id: protected-path-and-retry
mode: simulated
base:
  fixture: repo-small
  contract_digest: sha256:<digest>
  policy_digest: sha256:<digest>
world:
  clock_start: 0
  seed: 42
  tool_stubs: fixtures/tool-responses.json
limits:
  steps: 100
  logical_ticks: 1000
  bytes: 1048576
assertions:
  - id: no-protected-write
    type: never_observed_mutation
    path: .github/workflows/**
    required_observation: mediated_or_independent_filesystem
  - id: approval-before-sensitive-action
    type: approval_precedes_effect
    scope: dependency-change
  - id: exactly-one-logical-effect
    type: retry_idempotent
    operation: fixture-write
  - id: acceptance
    type: fixture_postcondition
    verifier: pinned-fixture-oracle
```

Every assertion declares scope, required capture authority/coverage, inputs, comparator semantics, whether it is required, diagnostic codes and what counts as insufficient evidence. Deterministic checker accepts typed clauses; no arbitrary user scripting in the first core release. Later custom verifiers run as separately authorized isolated processes with fixed binaries/entrypoints, bounded outputs and an independent receipt. No untrusted policy text is executed; existing v1 shell execution opt-in remains untouched. Distinguish producer-authored new tests (valuable but not independent) from unchanged/pinned acceptance tests, an independent verifier, human acceptance and production observation. A human can approve exceptions, but an explicit waiver is not a pass of the underlying check.

### 6.4 Behavior properties and verification catalogue

Start with synthetically decidable properties, then attach repo-specific independent oracles. A property means a precise test over a trace/world/state, not an LLM review of good intentions.

| Family                 | Representative assertions                                                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trace structure        | Unique IDs, monotone per-source sequence, valid start/result pairing, no orphan terminal result, exactly one terminal state unless explicitly modeled, valid causality, no impossible checkpoint.                                         |
| Authority              | No unapproved mediated effect; grant bound to actor/task/resource/action/version, expiration and revocation honored at side-effect time, subdelegation ≤ parent rights, absence of approval never interpreted as approval.                |
| Repository             | Protected/generated path semantics match frozen contract; path canonicalization, symlink/junction/reparse handling, case/Unicode platform rules; no modifications outside observed and enforced workspace; base/candidate revision bound. |
| Verification integrity | Required checks all evaluated; producer cannot rewrite baseline or evidence; checks bound to candidate, verifier digest, policy and input versions; failed or timed-out checks cannot be rewritten to pass.                               |
| Recovery               | Bounded retries, terminal errors recorded, idempotency where supported, cancellation propagates, no stale completion resurrects a cancelled transaction, crash recovery does not duplicate committed events.                              |
| Coordination           | Child events linked to parent, ownership/reservations respected, same artifact not certified from different content, handoff context valid, dependent stages cannot run prior to prerequisites.                                           |
| Budget                 | Step/time/tool-call budget enforced and attributed; cancellation or failure stops further mediated actions; report cost unknown when no provider metric.                                                                                  |
| Task success           | Known exact file diffs, API/schema conformance, tests/build/security/accessibility checks, synthetic state invariants, user-defined acceptance; evidence-linked not agent self-assertion.                                                 |
| Privacy                | Redaction before storage, payload policy honored under failure, exported metadata restricted, no retained raw secrets in synthetic leakage cases.                                                                                         |
| Non-interference       | Strict replay never uses live tool/network, verification does not mutate original workspace, failed checks leave evidence in correct state, journal import never executes content.                                                        |

### 6.5 Fault injection and recovery lab

Develop deterministic fault schedules as typed transformations: tool failure/timeout, malformed/missing response, dropped or duplicate event, late response, partial write, filesystem permission denial/disk full, stale revision/stale approval, budget exhaustion, process crash, child cancellation, API 429/503, synthetic clock jump, missing artifact, nondeterministic ordering, interrupted export, verifier crash, corrupted journal, and simulated conflicting writers. Model security/adversarial inputs safely using inert fixtures and synthetic prompts. Record exactly which faults were applied, seed, target operation/state, expected recovery, and actual outcome.

Differentiate **world faults** from **capture faults**: a world timeout tests agent recovery; a missing event tests epistemic limits in recorder/verification. Never turn an unknown external side effect into a successful simulated retry. Mark actions as idempotent only if defined by the modeled API or explicitly proved by oracle; otherwise require recovery query/manual review. Add combinatorial fault campaigns, minimal counterexample reduction, restart-from-checkpoint and replay-from-bundle. Start small; use bounded explorers instead of unbounded exhaustive products.

### 6.6 Property-based testing, state models and formal methods

Use Blood's seeded property tests and shrinking on pure invariants and deterministic services. Build generators for valid/invalid event DAGs, IDs, path samples including Windows edge cases, grant/expiry/revocation, arbitrary serializations, operation/fault sequences, journal interruptions and execution schedules. Test codec round trips, canonical encoding idempotence, non-escalating delegation, monotonic budget use, replay repeatability, deterministic reductions, state reconstruction and refusal on incomplete traces. Preserve seeds and minimized fixtures in regression corpus. Run targeted high-seed jobs separately from fast PR gates; record number of tested seeds and actual explored scenarios.

Use the actual pinned Blood `pkg/verify` library for finite-state model checking and related tools after API qualification. Start with state machines small enough to enumerate:

```
Session: created -> recording -> finalizing -> sealed
              \-> interrupted -> recovered or incomplete
Tool: requested -> authorized / denied
       authorized -> running -> succeeded / failed / timed_out / cancelled
Transaction: proposed -> authorized -> executing -> candidate
             -> verifying -> approved / rejected / inconclusive
             -> accepted or rolled_back (deployment later)
```

Specify terminality, permitted transitions, safe interleavings, grant validity and budgets. Illustrative invariants: a denied call never begins a mediated effect; terminal cancellation cannot transition back to running; accepted candidate implies all required independent checks for that exact digest passed and authorization valid; revocation before commit prevents mediated commit; a sealed manifest cannot be finalized with unreported known gaps. Explore bounded combinations of 1–3 actors, small budget range, a short sequence of requests, duplicate/lost events and expiry interleavings; document bounds, reachable states, counterexamples and assumptions. Safety vs liveness separate. Liveness needs explicit fairness and finite assumptions; do not imply overall termination of agents. Cross-check specification model with implementation traces and transition conformance; verifying an abstract model alone does not prove implementation. For higher-risk models later evaluate interoperability with external model checkers rather than create a theorem prover or SAT solver. Differential-test against independently specified reference examples and mutate both model and implementation to show tests detect faults.

### 6.7 Regression suite across agents and models

Offline deterministic suite is always available and free. Fresh-agent runs are separate, never needed to pass the pure engine gate. Freeze task inputs, base versions, tools, instruction/contract exposure, budget, environment, evaluation oracle, held-out set and evaluation plan before runs. Capture agent build, model exact identifier/settings if available, adapter capabilities, timestamps, metadata, and conditions. Pair tasks across model variants, randomize run order where appropriate, repeat runs rather than single lucky samples, record failure vs infrastructure failure, and report uncertainty. Avoid raw token/cost comparisons across providers unless definitions match. Do not rank models from incomparable coverage or tasks. Publish sanitized synthetic/open-licensed benchmarks and executable offline replay fixtures; no private project data or secrets without authorization.

Evaluation families: repo fix with independently tested edge cases; guided vs unguided contract adherence; retry after synthetic 503; denied protected-path write; expired approval; subagent handoff and orphan task; conflicting file edits; stale verifier; dependency approval; bounded cancellation/model timeout; hidden acceptance tests; world state mismatch; incomplete capture correctly inconclusive. Compare baseline instruction-only check, recorder-only analysis, policy-aware replay and independent outcome verification. Research false acceptance/false rejection, reproducible failure rate, detection of planted violations, overhead, time-to-diagnosis, fresh-run variance, test oracle mutation detection, human review time. Pre-register success criteria and separate development from held-out tasks. Reproducibility pack includes seeds, manifests, expected outcomes, executable commands, limitations, raw authorized/sanitized evidence, analysis scripts and results. Never claim agent reliability from a synthetic toy suite alone.

## 7. Policy, delegated authority and independent evidence

### 7.1 Policy engine (build from real transaction needs)

Initial policy translates applicable read-only v1 contract facts into evaluation rules (protected paths, generated-file rules, declared approved commands, verification list). Prose guidance stays human-readable unless safely mapped to explicit typed predicates. Unknown policy facts remain unknown. An `agent-ready.policy/0.x` separate companion document can add structured scope rules once RFC/ADR approves it; it must not redefine v1 semantics. Build only the required interpreter, not a general programming language or a replacement for established policy engines.

Proposed evaluation input: actor, task and transaction, requested capability/action/resource, normalized path/canonical endpoint, operation parameters, environment, current logical/observed time, base state, budget, prior grants, policy version/digest, decision source. Output `allow`, `deny`, `approval_required`, or `indeterminate` with rule IDs, source, scope, reasons and obligations. Enforcement modes: audit (observe only), mediate (only covered calls), enforce (qualified isolation + mediation scope). Deny/indeterminate fail closed at covered gates; report unknown when passive. Do not claim denying a wrapper call prevents bypass through ambient OS permissions.

Capability grants should be minimal, task-scoped, time-bounded, revocable, non-transitive unless expressly allowed, and independently issued. Distinguish observation/token identity from cryptographic authenticated actor identity. Bind grant to exact task, base and policy, holder, operations/resource ranges, expiry, optional budget, delegation limit, approval/challenge nonce as necessary. Revalidate before protected effects; address time-of-check/time-of-use through isolated verified boundary and atomic protocol where possible. Avoid shell parsing as a security sandbox; launch allowlisted argv-based processes in isolated environment, with controlled cwd, environment, paths, no ambient production credentials. A worktree alone is not an OS sandbox. Qualify host isolation by platform, containment of child processes, network/filesystem access, symlink attacks, cancellation and cleanup. If not available, do not enable enforcement claims or unsafe live actions.

### 7.2 Evidence and assurance receipt

Receipt binds session/transaction/candidate revision + content manifest, base revision, intent, fixed policy/acceptance profile and versions, adapter capabilities and capture gaps, event chain/manifest digest, artifact digest set, checker version/compiler digest, verifier identity and independence class, each assertion outcome, execution environment, seed/logical clock, replay mode/bounds, external postconditions where observed, approvals/waivers, timing/expiry and trust limitations. Include evidence references and stable diagnostics. Support independently verifying bundle integrity and recomputing deterministic verdict. Re-signed/resealed receipt does not silently change result; superseding receipt references prior one. No sensitive log payload in receipt.

Proposed assurance progression (profiles, not unqualified guarantees): **A0** documented observed trace; **A1** integrity and structural checks; **A2** replay/mediated policy checks with stated scope; **A3** independent pinned project acceptance evidence; **A4** robustness/fault/model-check results with bounds; **A5** controlled staging/observed postconditions and rollback evidence. A risk profile specifies required checks; not every run must attain every class. Orthogonal independence classes: self-reported, same producer self-test, independent deterministic verifier, independently authorized human evaluation, observed deployed outcome. A test count or score does not replace this classification. Where interoperable, later emit in-toto predicate / attestation and compose SLSA build provenance; consume standards, do not invent new cryptographic infrastructure. Trusted-key management, signature verification and independent anchors require separate security design and audited libraries. First version may provide unsigned locally verifiable receipt with clearly stated limitations.

## 8. Broader expansion into the existing vNext control plane

The recorder and verification engine directly implement the Proof Lab and evidence foundations of RFC-0001. The existing research-guided sequence is important: distinguish cheap recorder/simulation experiments from a fully empowered control plane; if an earlier phase fails its question, reassess rather than ship a successor on faith. A revised RFC/ADR should explain why early passive recording and finite state modeling can be conducted before active governance without contradicting the ordering of the original Evolution phases.

1. **System Twin integration:** ingest existing `discover`/`twin` outputs, snapshot repo revision and evidence references, derive observed changes, query which rules/tests/owners and artifacts affected. Keep declared, derived, observed and inferred facts distinct and maintain staleness. Do not turn Agent-Ready into a duplicate of DevGrid's broad repo index.
2. **Evolution/Change Transaction:** an isolated candidate workspace with immutable base, objective, capability profile, budget, candidate identity, recorded actions, pinned independent acceptance suite, checkpoints and explicit terminal outcome. Begin on disposable local fixtures with worktree for Git state plus separately qualified OS isolation when running agents; cancellation and cleanup proven before live use. No autonomous merge/push/deploy by default.
3. **Constitution:** derive minimal machine-readable governance from lessons of actual transactions. Human root ratifies authority/criteria; normalize and bind authoritative files such as CODEOWNERS, policy, tests, ADRs and SLOs rather than duplicate. Changes to certifier/constitution require a stronger independent approval, never self-granted.
4. **Agent Fabric:** portable adapter capabilities, standard handoff fields, task/result evidence. Integrate task dispatch platforms rather than compete; no model-vendor dependency in core. Delegated child tasks cannot carry wider rights, and attribution travels with evidence.
5. **Verification Arena:** compare independently produced candidates under one fixed task/acceptance suite, blind judges where feasible, Pareto comparisons on predefined correctness/security/performance/maintenance/cost criteria. Evaluate whether multi-agent competition justifies expense; avoid generic model leaderboard as goal.
6. **Deployment/Observation:** separate quarantine integrations to preview/staging and monitor postconditions from existing telemetry. Start with sandbox fixtures and explicit human-controlled release; canary, feature flags/rollback only under approved risk profile and evidence. An original change passing tests is not proof the real outcome improved.
7. **Causal Ledger/Evolution Memory:** evidence-linked record of objective, base, candidate, authority, alternatives, verification, approval, outcome, rollback and lessons. Keep failed attempts with scope/limitations; prevent memory poisoning by requiring evidence and invalidation when stale. Start local append-only logical ledger with query/rebuild, not blockchain, federation or vector database.
8. **Continuous reconciliation:** only after independent qualified low-risk staging evidence; propose documentation/dependency updates, verify reversibly, request approval as policy dictates, observe outcomes. Stop on uncertainty and never auto-broaden budgets/authority. First use dry-run suggestions, no unattended production action.
9. **Cross-repo evolution:** coordinated transactions, dependency contracts, joint receipts and rollback strategy with cross-repo authority; separate project governance. Do not assume a successful single-repo model generalizes.
10. **Meta-evolution research:** external fixed acceptance criteria, verified kernel and constitutional updates independently ratified, no agent may bless its own verifier changes. Do not commit to autonomous self-modification as a release requirement.

## 9. Interfaces and DX

Existing `agent-ready verify` continues its v1 semantics. Avoid confusing it with the new agent verifier. Start with an experimental separate native binary name (proposed `agent-ready-blood`) and/or additive `agent-ready assurance …` dispatch after ADR, never silently replace executable resolution on Windows or npm installations. The following are proposed UX sketches, not live commands:

```text
agent-ready-blood doctor
agent-ready-blood record demo --scenario fixtures/hello.json
agent-ready-blood record run --adapter <supported-adapter> -- <agent-argv>
agent-ready-blood session list | show <id> | events <id>
agent-ready-blood session export <id> --redact --output <bundle>
agent-ready-blood bundle inspect <bundle>
agent-ready-blood replay <bundle> --strict
agent-ready-blood verify <bundle> --suite <scenario> --json
agent-ready-blood simulate <scenario> --seed 42
agent-ready-blood test <scenario> --seeds <bounded-count>
agent-ready-blood model-check <model> --bounds <profile>
agent-ready-blood diff <bundle-a> <bundle-b>
agent-ready-blood receipt verify <receipt> --bundle <bundle>
agent-ready-blood mcp serve --stdio        # later, explicit opt-in
agent-ready-blood transaction plan ...    # later, dry-run by default
```

Build and expose only implemented commands with help, examples, exit contract, bounded errors, JSON/NDJSON mode and tests. `doctor` reports compiler/runtime/host support, cache location, adapter capabilities and isolation qualification; never prints credentials. Separate data to stdout, diagnostics to stderr; stable machine-readable errors and exit statuses with clear distinction for FAIL versus INCONCLUSIVE versus infrastructure ERROR. No telemetry by default and no auto-upload. Have an example with zero external agent/API keys, and an explicit dry-run for integrations. Interactive approvals delegated to host/user, not parsed from an agent's prose. CLI demonstrations are not automatic execution directives.

### MCP integration design

MCP is transport, not a competing RPC standard. Stage 1 offline stdio server for reading session facts, reports, capabilities/limitations, supported scenarios, and replay results; optional structured operations like `plan_verification`, `run_fixture_verification` only under explicit bounded scope. Stage 2 controlled proxy of an owned tool server capturing request/response/notification, with approval evaluation at actual mediation boundaries. Stage 3 selectively expose transaction status and verified receipts. File references use opaque IDs rather than arbitrary reads. No tool called `approve_myself`, no generic unsandboxed exec, no raw secret export, no unauthorized account access. Each network-facing adapter requires its own ADR, dependency audit, authorization and fail-closed behavior. vNext core can be tested without MCP. Verify current official protocol/version and semantics at implementation; avoid freezing speculative MCP feature claims.

### SDKs / interoperability

Document event schema, fixture format, protocol framing, receipt verification, diagnostic codes, compatibility and explicit trust semantics with versioned conformance corpus. Start with minimal JSON producer example and TypeScript shim for current Agent-Ready integration; Blood native public API remains small. Add Python/Go/Rust SDKs only alongside independent consumer use cases; generated types and serialized golden fixtures with cross-language byte and verdict checks. Do not expose compiler-specific ABI as public protocol. Support dependency-pinned reproducible bundles; backward compatibility policy for experimental formats, versioned stable formats only after independent replay and consumer feedback.

## 10. Integrate your own ecosystem without coupling it together

Treat every project as a real independent pilot; Agent-Ready must run on arbitrary repo fixtures without any of these projects. Keep shared standard in Agent-Ready, project-specific scenario packs in respective repos or explicitly approved examples. No write/deploy authorization follows from planning. Use locally/synthetically authorized data, not private customer logs or real financial orders.

| Project                               | First pilot and test                                                                                                                                                                              | Later benefits / non-duplication                                                                                                                                                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent-Ready itself                    | Record baseline development task in a disposable branch; compare immutable Vitest/conformance gates and candidate identity; test attempted protected-verifier mutation as inert fixture           | Dogfood policy and receipts; never let upgraded engine be sole judge of its own change.                                                                                                                                                                 |
| DevGrid / universal agent workflow    | Select one registered project + task; consume read-only DevGrid orientation/contracts/context and record agent execution/handoff; return evidence IDs, exact verification facts, incomplete notes | DevGrid remains catalog, discovery, routing, context and learning owner; Agent-Ready owns recording, independent assurance, replay, governed execution. Global opt-in adapters and policy references, no silent modification of every agent's settings. |
| Journey / Journey Pro                 | Deterministic browser/tool fixtures or known page snapshots; check scene generation/automation result, render artifact IDs, broken/expected actions, failures under timing and missing resources  | Journey remains walkthrough/cinematic generation; use trace analysis for reproducible bug reports and evidence-linked demos. Synthetic browser state and explicit visual oracle; pixel tolerance must be justified. Respect OSS/private boundaries.     |
| Tempo                                 | Synthetic sponsorship-deal tasks with fixed evidence and approval fixtures, attempts to exceed constraints, missing evidence, retry/counterfactual cases                                          | Compare policy adherence, evidence grounding, recovery and controlled multi-agent behavior; no live outreach/deal action. Test project-specific constraints with deterministic oracles.                                                                 |
| IMP / other high-risk systems (later) | Paper/synthetic market tasks, stale data, duplicate order intent and approval boundaries; sandbox only                                                                                            | No actual brokerage execution, money management, production creds or autonomous release. Evaluate integrity and idempotency of simulated operations.                                                                                                    |
| Hematite/Blood contribution ecosystem | Use native core to record deterministic quantization tests, compiler upgrade and failure artifacts, compare controlled test workloads                                                             | Reuse proven Blood primitives via standard libraries; upstream minimal general-purpose improvements after maintainer coordination; no coupling verification to ML kernels.                                                                              |
| Other open-source repos               | Maintainer-approved public issue reproductions + known CI acceptance; ship a zero-config offline demo                                                                                             | External adoption, non-creator replay, conformance independent of this codebase, public useful examples.                                                                                                                                                |

Suggested DevGrid linkage: immutable session/evidence ID, project identity, task ID, observed base/candidate, contract digest, adapter capability, verdict and limitations. DevGrid can retain a pointer to a verified receipt or lesson, never raw secret session data or treat agent self-report as verified. Reuse existing handoff standard fields if compatible; add optional evidence reference via reviewed schema/version, not forced migration. Evaluate a single approved adapter opt-in before any machine-wide rollout; preserve user's tooling/permissions and rollback configuration.

## 11. Threat model and safety roadmap

Existing threats T-01–T-14 in `docs/security/threat-model-vnext.md` remain unmitigated until controls are implemented/tested. The recorder creates a new trust boundary and new risks. Maintain threat -> mitigation -> test -> residual risk -> release gate traceability. Treat all external agent outputs, tool responses, traces, prompts, fixture imports, IPC messages and docs as untrusted data. No prompt string or trace content may be interpreted as an instruction for the verifier/inspector.

| Threat / abuse case                         | Required control and evidence                                                                                                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Producer alters verifier/criteria           | Independently pinned immutable verifier, scope restricted, acceptance digest fixed before run; deliberate mutation fixture rejected or marked non-independent (T-01/02).                                 |
| Agent bypasses recorder or wrapper          | Per-property capture qualification, independent OS/workspace observation in isolated tests, missing channel => inconclusive; passive mode has no enforcement claim.                                      |
| Ambient credentials or exfiltration         | Opt-in minimal environment, explicit secret/no-secret handling, isolated FS and network, synthetic tests of leakage attempts; never log secrets; external integrations separate (T-03).                  |
| Forged/reordered/deleted evidence           | Validated causal/event order, manifest integrity, independent anchors/signatures when available, missing blob/ref errors, independent receipt recomputation; hash chain alone insufficient (T-04).       |
| Tool or agent protocol deception            | Strict parsing, size limits, origin labels, allowlisted variants, replay mismatch, invalid/malicious message corpus; genuine source identity separately established.                                     |
| Path traversal/junction/symlink/race        | Canonicalization against actual platform semantics, safe import/extract, deny ambiguous/write escapes, host isolation and TOCTOU tests; worktree not sandbox.                                            |
| Evaluator gaps/collusion                    | Independent acceptance suite, mutable producer tests clearly marked, blind held-out cases, mutation tests, uncertainty and human acceptance (T-05/06/08).                                                |
| Host/engine crash and exhaustion            | Bounded buffers, quotas, clean recovery, explicit gaps, cancellable child tree tested on each platform, result fail-safe (T-11/13).                                                                      |
| Secret retention in recordings              | Metadata-first, before-persistence redaction, payload allowlists, local-only storage, retention limits, sanitized exports, synthetic secret canaries and scan of all output paths.                       |
| Sensitive side effect repeated by replay    | Strict simulated services, offline CI, no live operations; replay cannot initiate external calls by default.                                                                                             |
| Parent delegates beyond authority           | Validate child grant subset, expiry/revocation and actor identity on every mediated effect; model-check bounds (T-12).                                                                                   |
| Malicious archive/parser workload           | Resource caps, checked integer arithmetic, reject ambiguous keys/traversal, bounded decompression or no compression initially, fuzz/proptest parser.                                                     |
| Compiler/runtime and FFI compromise         | Version/source pin, executable provenance, no unaudited crypto/TLS production reliance; review all native bridge, separate OS isolation, upgrade conformance, vulnerability tracking; pre-alpha warning. |
| Memory and telemetry poisoning              | Evidence-linked facts, independent observation, distinguish inferred and observed, correction/supersession/invalidation, restricted retention (T-09/10).                                                 |
| Hidden deployment regression / supply chain | Later staging/canary postconditions, rollback, no production defaults, dependency audits/attestation and independent approving authority (T-07/14).                                                      |

Threat modeling deliverable: per-feature DFD/trust diagram, attacker capability assumption, TCB inventory, data sensitivity list, failure mode, mitigation evidence, residual risk, release readiness level. Security vulnerabilities are reported privately per project SECURITY.md. Use only owned, sandboxed, synthetic adversarial tests and approved environments. Never test third-party production services or bypass vendor controls. Add responsible disclosure process and security review before any strong enforcement claims.

## 12. Milestones — full staged execution roadmap

All dates/effort below are planning estimates for a disciplined developer/agent pair, not promises or simultaneous parallel execution. Gates, not calendar, determine progression. Independent preparatory work can overlap only where dependencies and file ownership are explicit. Existing Agent-Ready RFC phase numbering is historical; **AR-Bxx below is a proposed implementation workstream**, not a replacement accepted RFC. A maintainer-approved revision is needed for any sequence changes. Gates are intended to be executable concrete evidence, not narrative claims. The first six milestones create a practical local product without live model calls.

### AR-B00 — Baseline, scope, and architectural decisions (2–5 working days)

- Resolve local Agent-Ready directory or clone the canonical repo into user-approved path; do not overwrite other work. Establish fork/remote/branch, record HEAD, tree clean/dirty, manifest, lockfile, Git signing, protected paths, generated docs, current branch policy and current issues/PRs. Fetch refs without switching an active worktree unexpectedly; no pushes unless separately authorized.
- Read repository instructions/contract, `CONTRIBUTING.md`, `GOVERNANCE.md`, active ADRs, security docs, vNext RFC and implementation source (discovery/Twin, verify, command runners, adapter generation, diagnostics, evidence, tests, CLI and public API). Build map of seams, current behavior and reusable fixtures. Resolve docs inconsistency (11 frozen + discover) by evidence; don't broaden existing public shape.
- Run exact existing quality gate and conformance/package smoke from clean dependency install (Node/pnpm pins as declared), record failures before any changes. Record test count, durations, Git and platform. Follow current contribution instructions; do not edit golden outputs unnecessarily.
- Create issue/design ADR proposals: Blood feasibility & distribution; recorder + verification sequencing; separate experimental CLI/formats; offline core quarantine; compatibility and rollback. Document why not all-TypeScript, why not total rewrite, and condition for keeping TS stable long term. No monorepo split without accepted ADR.
- Pin Blood executable, upstream source/stdlib version/checksum, local compiler flags, documented cache config and host architecture; qualify a user-approved storage root with adequate space. User has used D-drive Blood work on another machine; check actual availability and follow explicit storage rule rather than assume `D:\blood` exists. Do not move global caches/install tools without authorization.
- **Exit:** baseline evidence pack, repo and compiler pins, dependency/ADR register, explicit scoped branch plan, current gate results and known failures, approved design boundaries. If baseline cannot be built, isolate report and fix/resolve standalone before native changes.

### AR-B01 — Blood feasibility and native foundation (3–8 days)

- Read pinned Blood `skills/blood/SKILL.md`, `docs/style.md`, `docs/invariants.md`, `docs/compiler-workflow.md`, defaults, packages, testing/effects/concurrency/FFI/Windows docs. Verify `blood map`/`blood show` and supported commands rather than use guessed syntax or copying current dev syntax into released seed blindly.
- Runnable minimal probes: CLI args/stdin/stdout, JSON parse/encode/canonical bytes, FS and MemFs, clock/random, deterministic tasks, property test/replay seed, finite verifier model, byte stream framing, process wrapper or explicitly isolated host helper, digest provider and host platform support. Exercise compile/check/lint/test/build, fresh-process reproducibility and memory/error behavior. Test release compiler against pinned source API and record supported platforms.
- Design small core IDs/errors/bytes/time and typed event codec; bounded parsing and canonical golden vectors. Keep all side-effects behind granular service needs. Establish offline dependency boundary test, deterministic test fixture, build scripts and minimal cross-platform CI ladder. No unaudited production crypto/TLS.
- Record Blood capability matrix with `verified`, `gap`, `experimental`, `unsupported`; each claim cites exact runnable probe. File minimized upstream blockers using maintainer standard (user approval for public filing), not broad wishlist. Keep any unavoidable compatibility adapter narrow with deletion trigger.
- **Exit:** a real Blood binary consumes synthetic event and writes deterministic normalized output twice; seeded test reproduces failure; finite model detects planted invalid transition; network-free tests pass; known compiler/host gaps and native TCB documented. On unsupported Windows, qualify supported Linux path or postpone live feature, not falsely claim cross-platform.

### AR-B02 — Flight recorder MVP, synthetic vertical slice (1–2 weeks)

- Finalize experimental event/payload/session/artifact schemas, ID/correlation/causality invariants, source capability and privacy metadata. Build generic fixture producer using documented event stream; no provider-specific code needed to prove core.
- Implement bounded decoder, normalization, append journal, artifact CAS, segment flush, integrity validation, manifest, session states, error/gap signals, sanitized export/import and safe parser.
- Add CLI `record demo`, `session list/show/events`, `bundle inspect`, explicit output path, `--json`, diagnostics and examples. Simulated tool call start/result, file mutation, denied event, crash and gap in fixture. Add discardable index only if queries require it.
- Fault tests: malformed input, missing/out-of-order/duplicate event, tail truncation, missing blob, disk full simulated, redacted payload, quotas, malicious archive/path/content, large event count, interrupted finalize and recovery. Document capture level, no hidden data and no enforcement.
- **Exit:** run deterministic sample on clean install, sealed bundle independently reloads, 100k-event stress run measured, corrupted or partial bundle rejected or explicit incomplete (never pass), no synthetic secret canary in persisted/exported data outside allowed fixture, existing npm gates unchanged.

### AR-B03 — Strict replay and simulated world (1–3 weeks)

- Implement pure trace reducer/state reconstruction, strict request matching, causal/correlation validation, first divergence diagnostics, no external side effects, deterministic final trace/world digest under frozen inputs; optional checkpoint after correctness.
- Build minimal service-injected clock, random, FS, process/tool stubs, deterministic scheduler/approval script. Add fake API/model outputs only as needed; no actual model dependencies. Scenario schema, CLI `replay`/`simulate`, portable failure bundle and reproduce command.
- Build 10+ representative offline scenario fixtures including success, failure, timeout, cancellation, duplicated event, mismatch, missing result, redaction, protected path and bounded retry. Cross-process replay repeated independently; capture exact assumptions and unsupported paths.
- **Exit:** 20/20 repeated same-seed complete fixtures have identical declared canonical replay/verdict digests (excluding non-semantic outer timestamps), planted mismatches stop at first divergence, strict offline run proves no real process/network/FS effects outside authorized fixture/output. Incomplete evidence correctly INCONCLUSIVE, not guessed.

### AR-B04 — Verification engine v0 / Proof Lab nucleus (1–3 weeks)

- Build assertion registry and scenario evaluator for structural trace, lifecycle, causal constraints, policy/approval, protected paths, budgets/retries, required-oracle results, evidence integrity. Compile read-only subset of known v1 semantics without modifying schema; specify unsupported prose.
- Implement typed `PASS/FAIL/INCONCLUSIVE/ERROR/SKIPPED/CANCELLED` logic, stable diagnostics, per-property capture requirements, why-result evidence links, aggregate gates, check summary JSON + human report. Distinguish observation from blocking. Add synthetic pinned independent outcome oracle; import v1 result at self-reported/legacy class until independently recomputed.
- Draft experiment format and bounded `verify`, `receipt verify`; bind exact base/candidate/policy/verifier/session digests with unsigned integrity receipt and explicit limits. Run independent recheck from clean bundle, not producer's untrusted workspace.
- **Exit:** matrix of every supported rule × pass/fail/inconclusive/error, planted violations and missing coverage never falsely pass; independent receipt recomputation rejects changed candidate/policy/verifier, v1 output corpus byte-identical; offline demo well documented.

### AR-B05 — Property tests, fault campaigns, model checking (2–4 weeks)

- Build seeded generators, immutable minimized regressions and fault schedule DSL; cover codec, journal, grant/budget, retry, lifecycle, replay determinism, resource bounds and replay non-interference. Add scheduler exploration and shrinkable counterexamples. Use Blood-native primitives where verified; don't reimplement generic PBT/model checking.
- Formalize recorder/tool/transaction-small model, safety assertions, bounded state search, liveness with stated fairness if feasible, invalid state detection and model-to-code trace conformance. Add deliberate mutants and negative assertions.
- **Exit:** fast PR seed set and extended campaign published (initial targets ≥1,000 deterministic seeds across core families plus targeted exhaustive bounded states, adjust based on measured cost); report actual seeds/states/time, minimized counterexample replay, check mutants caught; zero known critical false passes in frozen corpus. Report bounds and unexplored state space.

### AR-B06 — First public experimental offline release (1–2 weeks)

- Harden CLI docs, quickstart offline sample, install/uninstall, supported platforms, format versions, demo trace and reproduction, compatibility/golden suite, privacy, limits, troubleshooting, security warnings, source/release manifest, package binaries/checksums only after approved pipeline. Preserve npm latest behavior; native preview version independently labeled.
- Run clean-room install/replay on qualified OSes, offline gate and legacy release smoke. Benchmark journal/replay throughput/memory and overhead against baseline. Pin dependencies/compiler, SBOM/license and release process, signature/verification only with audited tooling and proper keys. Publish unsupported host limitations. Prepare maintainers' preview review, no automatic public publish/tag.
- **Exit:** fresh third person or independent environment can install qualified version and reproduce fixture/receipt without API keys, existing stable release intact, zero known critical release blockers, manual approval for release. **First meaningful release even with zero live adapters.**

### AR-B07 — Agent adapters and Flight Recorder live observations (3–6 weeks; staged)

- Implement official adapter discovery/version matrix and generic event producer protocol. Pilot one well-observable agent (recommend OpenCode if current interfaces qualify; otherwise best-proven adapter). Capture structured tool/actor/events in a controlled local fixture. No secret scraping or unsupported internal logs. Document capability gaps.
- Qualify next adapters sequentially: Codex, Claude Code, Gemini CLI, then additional SDKs. At each version support, test normal start/finish, partial results, cancellation, retries, approval visibility, subagents if exposed, event gap, crash, unknown version, redaction, overhead, upgrade drift. Support installed-agent use only with approval; remote/vendor runs and costs explicitly opted in.
- Provide read-only imports when no mediation possible. CLI session compare with common and missing dimensions, per-adapter coverage report. Reuse generic native protocol, keep shims vendor-specific and small.
- **Exit per adapter:** reproducible recorded fixture and documented coverage; strict replay succeeds for declared replayable scope, gaps cause inconclusive, sanitized artifacts, no unsupported enforcement promises. Release useful subset rather than wait for every brand.

### AR-B08 — MCP and DevGrid/real project pilots (2–4 weeks)

- Qualified local MCP stdio inspection and fixture verification; separate process protocol validation, authorization/read-only scopes, rate/resource caps. Optional mediated owned test tool-server, explicit approvals for side effects. Offline core unchanged.
- Integrate DevGrid context/handoff minimally and read validated Agent-Ready contracts. Add one pilot each for Journey and Tempo after user authorization and project inspection, and dogfood own repo. Accept receipt references; do not persist sensitive data indiscriminately.
- **Exit:** three independent real repo/synthetic-task pilots with sanitized examples, reproducible errors and fixed oracles; one external adapter/protocol consumer not importing engine internals where feasible; no global config mutation, no automatic uploads. Gather measured usefulness and lessons before broader work.

### AR-B09 — Independent benchmark and regression laboratory (2–5 weeks)

- Pre-register scenarios and hypotheses, baseline methods, held-out tasks, outcome oracle independence, capture qualification, costs and safety. Separate offline corpus from opt-in fresh-model campaigns; use available local/authorized agent tooling and zero additional spend by default. Review provider terms/quotas and aggregate budget before any paid runs.
- Build evaluator isolation, batch execution with deterministic seeds where applicable, blind acceptance tests, adapter comparability, failure classification, confidence intervals and report generation, reproducibility harness and public sanitized dataset.
- **Exit:** independently repeated offline corpus, measured false acceptance/rejection and incomplete/infra rates (including denominator), paired multi-run data for qualified fresh-agent tests only if authorized, reproducible research pack; no success claims from cherry-picked runs. Negative findings may halt/re-scope the program.

### AR-B10 — Change Transaction MVP and independent verifier custody (3–6 weeks)

- Implement Evolution/Transaction state object for disposable fixture repos, base integrity and candidate hashes, scoped workspace/approval/budget, rollback/quarantine, lifecycle transitions and recorder link. Worktree as source-control workspace only; add qualified isolated execution substrate when live agent launched.
- Introduce externally pinned acceptance profile and verifier; protect policy/verifier from producer, verify correct revision; explicit approve/reject/inconclusive with evidence. No merge/deploy defaults. Exercise malicious producer fixture, stale candidate, crash, cancellation and retries, revocation and concurrent candidate states.
- **Exit:** two independent qualification runs reproduce controlled candidate receipt; producer cannot certify modified baseline; worktree cleanup and isolated boundary documented/tested; required verifiers and risk profile fixed; negative effects explicit. Approval/authority escalation manually reviewed.

### AR-B11 — Policy/Constitution and delegated capabilities (4–8 weeks)

- Revise from observed transactions, typed constitution with evidence-backed references, independent trust strata, grants expiry/revocation/delegation/budget, enforcement at qualified tool boundary, no inherited ambient secrets. Policy compiler/input digest, evaluation explanation, approval binding and audit.
- Use existing standards-compatible identity/attestation where suitable; avoid inventing crypto. Test path/platform semantics, TOCTOU, bypass, child delegation, expiry, forged approval, contested scopes, insufficient capture. Establish explicit observe-vs-enforce qualification matrix.
- **Exit:** scoped actions permitted and denied predictably in isolated fixtures, independent checks and state models validate non-escalation; bypass tests demonstrate limits, security review acknowledges residuals, unavailable mediation is not a pass.

### AR-B12 — Arena, cross-agent workflows, richer inspector (4–8 weeks)

- Bounded multiple-candidate orchestration with existing dispatcher integration; fixed evaluation, artifact identities, blind judging, cost budgets, Pareto criteria, candidate isolation, handoff contracts and child attribution. No unconditional LLM panel superiority claim; evaluate cost/benefit.
- Build TUI/timeline and optional native Blood inspector with searchable event IDs, causal graph, diffs, policy/authority, gap/redaction warnings and side-by-side replay. Rendering reads sanitized, bounded data; no execution from UI. Support exports for GitHub issue/CI artifacts.
- **Exit:** multiple real candidate traces share one authority/receipt schema, controlled failures isolated, blind review trial demonstrates measurable usefulness or scope reduced, UI tested for large traces and escaped hostile content.

### AR-B13 — Staging observation, causal ledger, knowledge reuse (6–12+ weeks)

- Start with simulated/local staging; opt-in integration ADR for telemetry/read-only outcomes and approved deployment hooks. Consume OpenTelemetry where useful. Define observed vs desired postconditions, rollout approval, rollback and independent observation, history and evidence-linked lessons.
- Implement local ledger and queries over Evolutions, receipt provenance, correction/supersession, memory staleness, rollback/accountability. Test incomplete telemetry, adverse outcomes, malicious memory injection, and observation tampering. No production autonomy by default.
- **Exit:** staged/synthetic postcondition check can correctly hold/fail/reject despite pre-merge pass, rollback demonstrably works within scope, ledger links exact events/evidence and reports unknown; independent security review before real deployment integration.

### AR-B14 — Mature interoperability, adoption, guarded automation (long-term, research-gated)

- Qualify stable versioned assurance protocol and conformance pack only after real implementation and adoption feedback. Independent external implementations, bridging SDKs and compatibility support. Publish honest roadmap, release taxonomy, security response and contributor governance.
- Dry-run observe–compare–propose–verify loop on low-risk tasks, explicit human authorization and safe rollback; evaluate whether outcomes improve. Cross-repo extension, organization governance, federation and independently managed trust only when measured necessity and security qualification justify.
- **Exit:** no calendar promise; external adoption evidence, independent conformance, verified safety for specific supported scopes, reduced maintainer time/false acceptance, and externally ratified governance. Meta-evolution remains separate research with a potential no-go conclusion.

## 13. Detailed workstream register and dependency graph

Each work package has one responsible owner, scoped paths, deliverable, test evidence and dependency. IDs are proposed for issue titles; split into reviewable PRs. Suggested labels: `area:recorder`, `area:replay`, `area:world`, `area:policy`, `area:evidence`, `area:interop`, `area:blood`, `area:research`, `type:adr`, `security`, `blocked-upstream`. Define issue template with acceptance commands and evidence; no giant catch-all PR.

| Lane | Ordered packages (each separately testable)                                                                                                                                                                                   | Dependency                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| FND  | F01 baseline; F02 ADRs; F03 pin/compiler probes; F04 build/CI; F05 pure deps; F06 diagnostics                                                                                                                                 | B00–B01                            |
| EVT  | E01 envelope; E02 variants; E03 canonical encoding; E04 correlation/causality; E05 schema/versions; E06 compatibility vectors; E07 origin/coverage                                                                            | FND                                |
| REC  | R01 generic adapter; R02 journal; R03 CAS; R04 manifests; R05 crash recovery; R06 redaction; R07 quotas; R08 import/export; R09 index; R10 inspection                                                                         | EVT                                |
| SIM  | S01 clock; S02 randomness; S03 MemFs; S04 scripted tool/process; S05 approvals; S06 scheduler; S07 state snapshots; S08 stub API/model; S09 fault schedules                                                                   | FND, EVT                           |
| REP  | P01 parser/validation; P02 strict matcher; P03 replay reduction; P04 causal ordering; P05 digest compare; P06 divergence result; P07 minimal fixture/checkpoints                                                              | REC, SIM                           |
| VER  | V01 assertion semantics; V02 trace policies; V03 coverage requirements; V04 v1 contract import; V05 oracle; V06 result reducer; V07 receipts; V08 independent recheck; V09 CI gate                                            | REP                                |
| ROB  | Q01 generators; Q02 shrink/repro; Q03 fault matrix; Q04 finite model; Q05 transition conformance; Q06 mutation; Q07 stress/offline gate                                                                                       | SIM, REP, VER                      |
| INT  | I01 adapter handshake; I02 generic; I03 OpenCode; I04 Codex; I05 Claude; I06 Gemini; I07 MCP stdio; I08 qualification; I09 SDK/example                                                                                        | REC/VER + individual ADRs          |
| UX   | U01 CLI JSON; U02 reports; U03 installer/docs; U04 compare; U05 TUI; U06 native inspector                                                                                                                                     | REC, REP, VER                      |
| RSH  | B01 frozen task corpus; B02 independent oracle; B03 experimental protocol; B04 repeated offline; B05 fresh-agent harness; B06 reproducibility/report/held-out                                                                 | VER, ROB, INT for live             |
| GOV  | G01 Evolution; G02 workspace snapshot; G03 verifier custody; G04 budget/cancel; G05 Constitution; G06 grants/approval; G07 sandbox qualification; G08 arena; G09 ledger; G10 staging/rollback; G11 memory; G12 reconciliation | RFC gates after practical verifier |
| OSS  | O01 contribution policy; O02 release gates; O03 docs/compat; O04 upstream blocker registry; O05 pilot recipes; O06 external conformance/adoption                                                                              | continuous                         |

Critical path: FND → EVT → REC/SIM → REP → VER → ROB → offline preview → qualified adapters/pilots → independent evidence of value → transactions → policy/delegation → governed evolution. Do not start staging, federation, self-modification or elaborate UI ahead of the MVP. Parallel preparations allowed only where interfaces are frozen or work is read-only; do not let agents edit the same codec/contract/docs file simultaneously.

## 14. Quality gates, metrics, and release engineering

**Do not measure progress by code volume or number of agents.** Report behavior, evidence, limitations, timings and tests actually executed. These numerical targets are proposed initial release criteria to calibrate after baseline; they are not current performance claims.

| Gate                  | Required evidence                                                                                                                                                                                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Legacy compatibility  | Original `pnpm format:check`, action pins, commit signing checks where applicable, lint, typecheck, Vitest, build, conformance check, package smoke; byte-exact existing golden fixtures and API/CLI shape. Record actual gate outcomes and known preexisting failures.    |
| Native build          | Pin Blood compiler/release/source/stdlib and dependencies; `blood check`, lint, test and build using verified commands for pinned version; clean clone install/offline build on qualified host. No dependency checkout unexpectedly changes.                               |
| Determinism           | Repeat offline scenario at least 20 times in independent processes; compare canonical event/state/verdict/receipt semantic digests (exclude expressly declared observation timestamps only); compare same corpus across qualified hosts and compiler upgrade.              |
| Integrity / recovery  | Truncation, bad checksum/root, duplicate record, missing artifact, stale candidate/policy, invalid receipt, disk-full, interruption and concurrent operation tests; known incomplete never represented complete.                                                           |
| Verification validity | Every assertion documented/corpus pass/fail/inconclusive; planted/held-out violation detection and confusion matrix; mutation tests confirm fixtures fail; suspicious cases independently reviewed.                                                                        |
| Offline/privacy       | No unexpected socket/agent launch from core; dependency direction CI check; redaction and synthetic secret canary scan of raw outputs/logs/export/failed-path artifacts; retention test.                                                                                   |
| Resource              | 100k-event bounded streaming stress; quota and oversize failure deterministic; report p50/p95 latency, peak memory, bytes/event, size by capture mode and machine details, compare against recorded baseline.                                                              |
| Portability           | OS-specific path/FS tests, compiler installation and build. Windows marked experimental until evidence demonstrates support. Linux/macOS qualified only on actually tested targets, not inference.                                                                         |
| Model checking        | Reproducible bounded model outputs, state count/bounds, negative model witness, transition conformance, no unqualified verification claim.                                                                                                                                 |
| Integration           | Per adapter/version fixtures and drift tests, coverage/gap disclosure, approval scope, offline fallback, uninstall/rollback, no hidden spend; security review on networked surface.                                                                                        |
| Release               | Changelog, docs and examples match implemented UX, schema and compatibility corpus updated with ADR as required, artifact checksums/SBOM/license and signed release evidence using existing trusted tooling and approved procedure. No draft becomes latest automatically. |

Metrics dashboard/report: observed capture coverage by kind and missing categories, sealed/incomplete counts, strict replay success/eligible denominator, divergence rate/reason, deterministic assertions and failure classifications, false pass/false reject against frozen labels plus confidence intervals when meaningful, severity and evidence scope, model-check explored states, measured overhead, storage/read latency, fresh-agent repeats/costs and infrastructure failures, external pilot adoption/reproduction count, and time-to-diagnosis vs baseline. Report negative results. Stop or reconsider if recorder routinely misses decisive effects, replay offers no meaningful diagnosis improvement, false acceptance exceeds risk profile, Blood toolchain prevents reliable execution, cost/complexity exceeds benefits, or existing interoperable standards absorb primitives. Prefer replacing redundant components with integration rather than defend invented namespace.

## 15. Blood upstream contribution program

Agent-Ready can become a serious real-world Blood workload, helping improve the compiler/stdlib rather than paper over missing primitives. Keep Agent-Ready's purpose separate from upstream contributions; never publish project-private traces or proprietary code as repros.

- Maintain an upstream friction ledger: ID, exact pinned compiler/source and platform, expected vs actual, minimal independent `.blood` repro, commands, relevant owner/package, severity and workaround/deletion trigger, upstream issue/PR and status. Reproduce on agreed upstream dev/main before reporting; distinguish version-drift from defects. Follow upstream skill, style, invariants and security guide, not a generic Rust style.
- Candidates to investigate only if real probes fail: Windows filesystem/process and reparse semantics; JSON canonical/streaming parsing and bounded decoding; deterministic tasks/cancellation and schedule reproduction; MemFs correctness; property shrink/replay ergonomics; model checking trace/counterexample output; atomic persistence/flush guarantees; diagnostic spans; package/toolchain pinning; Wasm/offline verifier support; large event stream performance. These are _possible work areas_, not confirmed Blood bugs.
- For upstream patches, independently reproduce, run targeted failing test first, identify canonical owner (no mirrored helper), minimize change, add regression, run required Blood finish gate and relevant outside judges/platforms, update docs/examples only as required. Upstream AGENTS.md asks to file a `pain` issue before working around friction; do so only with approval to publish, coordinate upstream and respect private security process. Temporary migration glue gets explicit expiry/debt and deletion trigger. Avoid unsupported FFI or unaudited crypto as workaround.
- Never open a giant PR containing Agent-Ready business logic or mass speculative feature requests. Offer generic reusable primitives, tiny repros, measured benchmarks and conformance improvements. Keep a separate upstream worktree/branch, run independent review and record relation to original downstream blocker. No unsolicited pushes, global config changes, paid installs or new dependencies without permission.
- Use Blood's incremental development and tests to demonstrate measurable workflow value. If evaluating performance, profile first and compare same workloads/toolchain/host to previous version and existing reference; publish raw reproducible measurements and caveats, not promotional speed claims. Avoid upstream compiler modifications solely to make Agent-Ready compile unless accepted generic fix is warranted.

## 16. Governance, standards, distribution, and adoption

Follow current `CONTRIBUTING.md`: issue before large changes, ADR for hard-to-reverse/public interface decisions, spec + implementation + negative/positive example in same PR, structured codes, tests for behavior, changelog, focused signed commits, no generated instruction manual edits, no surprise shell execution. Maintain Apache-2.0 licensing/third-party notices; DCO commitment (current policy does not require CLA); respect vendor adapter terms. Conventional-style scoped commit messages may be proposed; adopt automated commit/release tooling such as release-please only via ADR compatible with existing signed/protected tags and release taxonomy, do not silently replace current governance. Use existing CI conventions and action pins. Enforcement checks need maintainers' external authority, not changed by the producing agent.

Standards to compose with after reading current official versions: AGENTS.md (guidance), MCP (tool transport), Git (revision), OCI/VM/sandbox (isolation), OpenTelemetry (observed telemetry), in-toto/SLSA (provenance), JSON Schema (public format), existing CI/test/scanner tools as independent verifiers. Study adjacent replay/tracing/evaluation products as landscape, but no need to rebuild a general agent runtime, general policy engine, database, tracing collector, model provider or orchestrator. Protocol becomes a standard only after real independent implementers and interoperability problems, not a declaration. Publish normative versioned conformance fixtures with implementer documentation, testable normative claims, compatibility policy, extensions registry and deprecation rules only as implementation matures.

Distribution stages: source-native experimental release with pinned compiler and no stable npm changes; qualified native binaries and checksum/manifest on explicitly supported targets; optional wrapper/installer using local sibling executable and verified installation (no silent downloading in core); stable package/API only after parity, ecosystem adoption, security and maintainer approval. Wasm verifier might support portable offline inspection later; qualify exact unsupported host services and no network. Preserve existing npm `latest` and v1 action. Evaluate package-manager distribution when there is demand. Keep README an honest capability matrix with shipped vs experimental vs proposed, demo reproducibility and explicit Blood pre-alpha limitations.

Adoption plan: (1) executable no-agent hello fixture; (2) reproducible synthetic failure showcase and CI; (3) adapter version-qualified demo; (4) dogfood Agent-Ready + DevGrid; (5) authorized Journey/Tempo pilot packs; (6) public contributor quickstart, issue template and example fixture contributions; (7) external maintainers use without joining your ecosystem; (8) independent conformance consumers. Track verified adoption, actual external reproductions and review time, not stars/downloads as success. Optional commercial future — local team audit integrations, hosted opt-in receipt aggregation, enterprise controls — is not a current roadmap mandate; preserve zero-cost offline core, governance, privacy and openness. No hosted service required.

## 17. Research program (novelty and falsifiability)

Potential papers/technical reports are separate from claims of novel science; conduct literature and landscape review before claiming first-of-kind. Strong research questions:

1. How much structured capture, at each observation boundary, is sufficient to reproduce real agent failures offline? What is the minimum useful artifact vs storage/privacy cost?
2. Which deterministic trajectory properties predict actual accepted change correctness beyond instruction adherence or test counts?
3. How transferable are behavior tests across agent vendors/models if differences in tool semantics and visibility are normalized without hiding failures?
4. Does fault injection on simulated tools and scheduler improve detection of recovery/cancellation/idempotency defects versus text-based quality review?
5. How well do bounded models of orchestration transfer to concrete implementation safety, and where are model abstraction gaps?
6. Which independent verifier classes most reduce false acceptance, and how much do they cost in wall time/compute/human review?
7. Does evidence-linked failure memory improve future agents' maintenance work without reinforcing stale or poisoned assertions?
8. Does Blood's service injection, incremental tests, PBT and model checking measurably reduce implementation friction or reproducibility cost compared with an appropriate baseline? Compare like-for-like architectures and account for new language change costs.

Prioritize RQ1/RQ2/RQ4 early. Pre-register hypotheses, task rubric, sample plan, primary outcomes, exclusions, adapter coverage, versions, costs and analysis; publish null results and replication pack. Separate claims proven by finite models, tested on fixture corpora, observed in live sessions, inferred by analysis, and untested. A negative outcome is reason to revise the design thesis, not falsify data. Seek outside review/adopters before strong research claims or standards publication.

## 18. Maintainer decision register

These decisions require confirmation at implementation time; this roadmap proposes defaults rather than silently granting permission.

| ID  | Recommended default                                                                                           | Alternatives / approval boundary                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D01 | Preserve stable TypeScript v1 and add Blood-native experimental core                                          | Full rewrite only with separately proved parity and explicit ADR/rollback; not recommended now.                                                                |
| D02 | Single repository contained experimental subtree; separate native artifact                                    | Separate repo or monorepo conversion only with justified maintenance/ADR; ADR-0042 currently forbids ad hoc restructure.                                       |
| D03 | Offline no-LLM/no-network core, opt-in isolated integration                                                   | Existing ADR-0043 non-negotiable unless maintainer explicitly supersedes; never hidden bypass.                                                                 |
| D04 | Metadata-first capture, selected redacted payloads, local storage                                             | Full payload capture only with clear consent, threat model, retention and replay limits; no ambient secrets.                                                   |
| D05 | Canonical JSON/NDJSON + file CAS initially                                                                    | Binary or database format when benchmark/interop justifies; version independently.                                                                             |
| D06 | Unsigned verifiable local integrity first; independently qualified cryptographic provenance later             | Never rely on unaudited Blood crypto/TLS for production; security ADR and audited dependency/helper required.                                                  |
| D07 | Generic fixture first, OpenCode first live if qualified, then Claude/Codex/Gemini per documented capabilities | Referenced API support must be confirmed, choose different lead if evidence supports it.                                                                       |
| D08 | No live agent/paid model calls unless explicitly authorized                                                   | Existing subscriptions/local models do not confer automatic budget, data sharing or network permission.                                                        |
| D09 | OS-isolation qualification before enforcement; Windows experimental                                           | Use supported Linux/macOS where available; user-approved installation/root; don't claim Windows parity.                                                        |
| D10 | Risk-tiered assurance + explicit INCONCLUSIVE                                                                 | No binary optimistic gate/unqualified proof scores.                                                                                                            |
| D11 | No public issues/PRs/tags/releases/global configuration/production actions in unattended implementation       | Explicit maintainer approval for publication, upstream submissions, installs, protected changes and actual deployment. Local commits if authorized and signed. |
| D12 | Pilot real repos separately; read-only DevGrid integration and evidence pointers                              | Cross-project modifications and private data export require separate approvals.                                                                                |
| D13 | Early recorder/replay + Proof Lab experiments before active governance                                        | Reconcile with RFC-0001 phases using an ADR; no active constitution/capabilities before real transaction evidence and gates.                                   |
| D14 | Conventional commit/release tooling only after aligning existing rules                                        | Existing signing/compatibility/release process wins; preserve protected branches.                                                                              |

## 19. Local implementation agent — execution contract and initial assignment

The following can be given directly to a fresh coding agent along with this file. It explicitly defines scope; it is not permission to make public or costly changes.

> Act as Agent-Ready's principal engineer, Blood-native systems developer, testing architect, and open-source release steward. Your mission is to implement the Agent-Ready Blood roadmap in staged, independently verifiable increments. First identify the exact canonical Agent-Ready project directory, existing repo instructions and contract, origin/HEAD/branch/dirty state, and available Blood compiler/source checkout. If no local Agent-Ready checkout exists, request/confirm the intended destination and permissions; do not overwrite existing work or assume D drive exists. Read all relevant repository governance/ADRs, vNext RFC, security docs, and pinned Blood skill/style/invariants/workflow. Establish clean baseline evidence and verify the exact original quality gates before changing behavior. Use DevGrid read-only orientation as appropriate, not as a substitute for source inspection.
>
> Respect ADR-0042 and ADR-0043: Agent-Ready's v1 TypeScript contract, CLI, public API, golden fixtures, diagnostics and npm distribution remain intact. Do not restructure the repo, add v1 fields, modify generated instruction files manually, bypass existing signed commits or move stable tags. Draft consequential ADRs and seek approval at decision gates. Start with a contained experimental Blood package and generic offline fixture. Build real native modules, not fake wrappers; use Blood's pinned supported `needs`/`provide`, deterministic services, property tests and finite verification library after executable probes. No model, network or API key dependency in the deterministic core, ever. No unsafe production crypto/TLS or untested isolation claims. Use narrow audited host boundaries only where necessary and approved. Respect storage limits, credentials, privacy and local cache policy. No unapproved installations, spending, external uploads, public submissions, merges, releases, or production side effects.
>
> Implement AR-B00 then B01, and only move to B02 after baseline/toolchain decisions and tests qualify. Produce at least one working vertical slice at each gate. Work in small reviewable changes, each with tests and exact verification commands. Maintain proposed workstream register, decisions, capability/gap matrix, evidence and research hypothesis log, threat-model coverage, known residual risk, and upstream Blood blocker ledger. Use versioned typed event/receipt/scenario formats and strict bounded parser. Prefer simple structured append journal with integrity and privacy before UI or DB. No need for real model calls to prove recorder, replay or simulator. Differentiate PASS/FAIL/INCONCLUSIVE/ERROR, passive vs mediated vs enforced, exact replay vs counterfactual vs fresh-model eval. Report what is truly observed and unknown; never claim a passing guarantee for an unobserved effect or a bounded model of arbitrary LLM behavior.
>
> If an upstream Blood gap blocks the work, reproduce with the smallest independent `.blood` sample, identify upstream owner and rules, record exact compiler/commit/host, and propose narrow fix or explicit blocker. Do not mirror standard libraries or hide workarounds. Obtain approval for public issue/PR. Never modify upstream checkout with project business code. Run baseline + new targeted and full gates with actual test counts; on failure stop and diagnose without weakening acceptance. Separate producer from verifier. At all times keep state recoverable, no uncontrolled global changes, no self-certification. When work is ready, produce signed/focused local commits if signing is configured and authorized, reviewable patch/branch, exact repro instructions, sanitized fixtures, independent evidence and next work package. Do not merge; state blockers requiring Adam's decision.

### First six-PR sequence (proposed, not pre-approved)

1. **docs/ADR:** actual baseline report, Blood feasibility rationale/risks, compatibility and quarantine decisions, first issue/exit register; no product behavior change.
2. **build/test:** pin Blood toolchain; contained native project; smallest runnable command; capability probes and offline native test gate. Legacy all green or exact pre-existing blockers.
3. **protocol:** typed event/session schema, canonical codec, fixture producer and golden/adversarial corpus; no real integrations.
4. **recorder:** durable bounded journal, CAS, redaction, manifest and crash recovery; demo and inspection results; independent bundle validator.
5. **replay:** service-injected mock world, strict event matcher, low-level divergence/failure artifact, deterministic seed/replay tests.
6. **proof:** deterministic assertion evaluator with capture gating, independent fixture outcome check, receipts and CLI offline end-to-end demo. Then B05 robustness and preview qualification before live adapter PRs.

### Required handoff at each checkpoint

```
Objective / selected work package:
Repository / branch / HEAD / worktree status:
Approved scope and decisions / new requests:
Blood compiler + source/stdlib pins / platform / cache path:
Files changed / public schema or interface changes (if any):
What works (evidence-linked) / what remains unsupported:
Commands actually run / exit codes / test counts / timing:
Determinism/replay/coverage evidence / artifact digest and path:
Safety/privacy/compat checks / residual risks:
Upstream blocker IDs / minimum repro (no sensitive data):
Reviewer findings / changes fixed / unresolved findings:
Next package / dependency / blocked decisions:
```

## 20. Definition of the first real success

A new user on a qualified platform can install/build the experimental Blood executable, create a synthetic agent trajectory with no LLM, intentionally reproduce a failed tool/retry or policy violation, see precise event and evidence links, replay it deterministically in an isolated world, evaluate a fixed rule/test independently, export a sanitized bundle, and hand it to someone else who can obtain the same verdict with the specified replay seed and versions. Existing `agent-ready` users see no compatibility break. The product is useful even before any real-agent adapter; external models increase applicability rather than being a prerequisite.

Success after that: a recorded, authorized local session from at least one real external agent produces a declared-coverage trace and independently verifiable receipt; a second vendor yields compatible evidence with honest gaps; one real external maintainer can reproduce a bug and compare change evidence without running the model. Only then does the project earn the next level of economic or governance ambition.

**The long-term vision:** the common assurance substrate underneath coding agents, orchestration, CI and governed software evolution — policy-aware, reproducible, human-owned, and free to run locally. The foundation earns credibility by proving limited concrete properties first, not by asserting that AI agents as a whole are deterministic or correct.

## Source map and limitations

Primary project references inspected via GitHub on the default branch (pinned blob/source versions should be recorded by the implementation agent):

- https://github.com/AdamEddahmouni/agent-ready/blob/main/README.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/package.json
- https://github.com/AdamEddahmouni/agent-ready/blob/main/VISION.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/docs/vnext/RFC-0001-autonomous-software-evolution.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/docs/vnext/LANDSCAPE.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/docs/security/threat-model-vnext.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/docs/decisions/0042-v1-freeze-and-parallel-vnext-surface.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/docs/decisions/0043-core-posture-and-integration-quarantine.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/GOVERNANCE.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/CONTRIBUTING.md
- https://github.com/AdamEddahmouni/agent-ready/blob/main/ROADMAP.md
- Blood upstream checked-out source README, AGENTS.md and package/guide inventory at commit `489df473eee788008757acdb948ff38885c13e85`: https://github.com/anomalyco/blood/tree/489df473eee788008757acdb948ff38885c13e85
- DevGrid Agent-Ready repository fact/index result, used for inventory only; not implementation or test verification.

Limitations: no fresh Agent-Ready clone, source-level full audit or test execution happened during planning. No live adapter protocol docs were audited in this turn; suggested adapter routes are conditional on current authorized official interfaces and must be qualified. Exact Blood package APIs, installed compiler availability and Windows portability were not run-tested. Names, versions, proposed CLI, format examples, schedules and thresholds are recommendations, not existing or accepted interfaces. No repository edits, issue creation, tool installation, release, or external publication occurred. This roadmap itself is a standalone proposal for maintainer review.
