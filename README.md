<p align="center">
  <img src="assets/brand/agent-ready-logo-lockup.png" alt="Agent-Ready" width="480">
</p>

<p align="center">
  <img alt="Agent Ready" src="https://img.shields.io/badge/agent--ready-standard-12BFF3">
  <img alt="Vendor Neutral" src="https://img.shields.io/badge/vendor--neutral-yes-35D4FF">
  <img alt="LLM Calls" src="https://img.shields.io/badge/LLM%20calls-0-28D67D">
  <img alt="Network" src="https://img.shields.io/badge/network-not%20required-7D8D98">
  <img alt="CLI" src="https://img.shields.io/badge/CLI-deterministic-12BFF3">
</p>

<p align="center">
  <img src="assets/brand/README-hero-banner.png" alt="Agent-Ready — Define once. Guide every agent. Verify the work." width="100%">
</p>

# <img src="assets/brand/agent-ready-icon.png" alt="" width="32" height="32" align="middle"> Agent-Ready

**Open infrastructure for constitutionally governed autonomous software evolution.**

Agent-Ready is an open, vendor-neutral specification and deterministic CLI
for describing how AI coding agents should work inside a software repository.
Like `package.json` for packages, `agent-ready.yaml` is the single,
schema-validated source of truth for a repository's commands, environment,
instructions, restrictions, verification requirements, and completion evidence.

**Define once. Guide every agent. Verify the work.**

No API keys. No LLM calls. No network access. Zero cost per run.

<p align="center">
  <img src="assets/cards/private-local-card.png" alt="Agent-Ready runs entirely locally — no API keys, no network, no LLM calls." width="100%">
</p>

## Direction: vNext

For a classified inventory of committed work, blockers, conditional phases and
research hypotheses, see the [master work inventory](docs/planning/MASTER-WORK-INVENTORY.md).

The project is in a **Phase 1 repository-intelligence research phase**. As of
2026-11-20, `main` declares version `0.7.0` with experimental discovery and
Twin commands; the latest verified publicly published release is `v0.6.1`.
The eleven legacy commands and version-1 repository contract remain frozen
under the pre-1.0 compatibility policy. Source code on `main` is not evidence
that an npm or GitHub release has been published.

The next chapter is one level deeper than instruction files. Agent-Ready aims to
become a control plane for autonomous software evolution — software that
commissions agents under explicit, time-bounded authority; verifies their work
independently of whoever produced it; deploys reversibly; observes what actually
happened; and retains the causal knowledge afterwards.

**None of that is built yet.** The direction is written down, reviewed, and
deliberately falsifiable, including the conditions under which it should be
abandoned:

- [VISION.md](VISION.md) — the design thesis
- [RFC-0001](docs/vnext/RFC-0001-autonomous-software-evolution.md) — the formal
  proposal: concepts, phases, research questions, success criteria
- [LANDSCAPE.md](docs/vnext/LANDSCAPE.md) — what Agent-Ready would own, and which
  adjacent standards it refuses to rebuild
- [Threat model: vNext](docs/security/threat-model-vnext.md) — the threat classes
  this direction creates, **none of them mitigated today**
- [Archived roadmap to 1.0](docs/archive/roadmap-v1.md) — the superseded forward
  plan, kept as history

## Why Agent-Ready Exists

AI coding agents are becoming part of everyday software development, but most
repositories still don't have a standard way to explain how agents should work.

Instructions are scattered across README files, contributor docs,
tool-specific rule files, hidden prompts, and repeated chat messages.
Agents guess which commands to run. Maintainers repeat themselves.
Verification is inconsistent. There's no proof work was actually done.

Agent-Ready fixes this with one structured contract.

<p align="center">
  <img src="assets/diagrams/before-after-instructions.png" alt="Before: scattered instructions across README.md, CLAUDE.md, .cursorrules, prompts, and tribal knowledge. After: one agent-ready.yaml contract." width="100%">
</p>

## The Repository Contract

At the center of an Agent-Ready repository is one file:

```
agent-ready.yaml
```

This file defines how agents should work inside the project. It carries:

- **Project metadata** — name, description
- **Environment** — runtime versions, package manager
- **Commands** — lint, test, build, typecheck, and custom commands
- **Verification** — ordered pipeline of commands that must pass before work is complete
- **Paths** — protected files (never modify), generated files (never hand-edit), ignored paths
- **Instructions** — hand-authored Markdown content and links to documentation
- **Architecture** — ordered boundaries, invariants, and durable decision links
- **Agent guidance** — actions to avoid, approval points, and essential context files
- **Adapters** — which agent instruction files to generate (AGENTS.md, CLAUDE.md, .cursorrules, Copilot, Gemini)

<p align="center">
  <img src="assets/diagrams/contract-flow.png" alt="Repository → agent-ready.yaml → Agent-Ready CLI → validation → generate adapters → enforce paths → execute verification → record evidence." width="100%">
</p>

### A concrete example

```yaml
version: 1

project:
  name: my-project
  description: A well-defined Agent-Ready repository.

environment:
  runtimes:
    node: ">=20 <23"
  packageManager:
    name: pnpm
    version: "10"

commands:
  lint:
    run: pnpm lint
  typecheck:
    run: pnpm typecheck
  test:
    run: pnpm test
  build:
    run: pnpm build
    description: Compiles the project into dist/.

verification:
  required:
    - lint
    - typecheck
    - test
    - build

paths:
  protected:
    - ".env*"
  generated:
    - "dist/**"
  ignored:
    - "node_modules/**"

instructions:
  content: |
    ## Conventions

    - Use `const` over `let` wherever possible.
    - Prefer explicit return types on exported functions.

    ## Architecture

    This project follows a modular structure. Each feature lives in
    its own directory under `src/` with its own tests and types.

  sources:
    - README.md
    - docs/architecture.md

architecture:
  boundaries:
    - Features must not import each other directly.
  invariants:
    - Shared utilities remain dependency-light.
  key_decisions:
    - file: docs/decisions/0001-modular-features.md
      summary: Features communicate through the shared layer.

agents:
  disallowed_actions:
    - Install packages without explicit approval.
  approval_required_for:
    - Changes to CI configuration.
  context_files:
    - docs/architecture.md

adapters:
  agentsMd:
    enabled: true
  claude:
    enabled: true
  cursor:
    enabled: true
  copilot:
    enabled: true
  gemini:
    enabled: true
```

<p align="center">
  <img src="assets/cards/yaml-example-card.png" alt="Example agent-ready.yaml configuration." width="100%">
</p>

## Deterministic by Design

Agent-Ready validation does not depend on an AI model. The CLI validates
`agent-ready.yaml` locally against a strict JSON Schema. It never calls an
LLM, never requires API keys, never sends code to a server, and never needs
network access. The same contract produces the same result every time.

<p align="center">
  <img src="assets/cards/cli-validation-card.png" alt="Agent-Ready validate output showing schema valid and status ready." width="100%">
</p>

The CLI ships **twelve real commands** — not documentation placeholders:

| Command    | What it does                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------ |
| `validate` | Discover, parse, and validate the contract                                                       |
| `inspect`  | Print the fully normalized contract                                                              |
| `generate` | Generate AGENTS.md, CLAUDE.md, .cursorrules, Copilot, and Gemini instruction files               |
| `check`    | Enforce protected paths against real Git changes                                                 |
| `analyze`  | Check instruction links, optional repository docs, and declared architecture/agent-context files |
| `schema`   | Print the bundled contract JSON Schema                                                           |
| `doctor`   | Inspect the host environment against contract requirements                                       |
| `explain`  | Print extended plain-language explanations of diagnostic codes                                   |
| `init`     | Scaffold a starter `agent-ready.yaml` from repository inspection                                 |
| `upgrade`  | Propose or apply safe, additive modernizations to an existing contract                           |
| `discover` | Build an evidence-bearing model of a repository, with or without a contract                      |
| `verify`   | Execute the contract's verification pipeline and record evidence                                 |

`discover` is the twelfth and the only one that works on a repository nobody
has described: it reports what it can prove, cites the file for every claim,
and marks anything it could not determine as `unknown` rather than guessing.
See [ADR-0044](docs/decisions/0044-repository-discovery-model.md).

`twin build` and `twin query` are experimental subcommands on the same track:
`twin build` writes a validated snapshot to an explicit path, and `twin query`
answers bounded structural questions from that file alone. They are on `main`
and are not part of the `0.6.1` npm package; v0.7.0 is the release that will
carry the discovery and twin surface.

Every top-level command supports `--json` for CI and tooling; `twin query`
does too, while `twin build` writes the snapshot to its `--output` path. See the
[CLI reference](docs/specification/cli-reference.md) for flags, exit codes,
and output shapes.

## What "Done" Should Mean

Agent-Ready's verification pipeline runs the contract's declared commands in
order and records pass/fail/timeout evidence for each. With `--record`, it
writes a JSON evidence file to the repo root — durable proof of what was
verified and what happened. No more vague "done."

<p align="center">
  <img src="assets/cards/completion-evidence-card.png" alt="Verification evidence: commands run, files changed, tests passed, assumptions listed, limitations documented." width="100%">
</p>

## Vendor-Neutral

Agent-Ready belongs to the repository, not the agent vendor. It generates
instruction files for all major coding agents from one contract:

**AGENTS.md** · **CLAUDE.md** · **.cursorrules** · **Copilot instructions** · **Gemini instructions**

One repository contract. Any agent. Write the instructions once.

<p align="center">
  <img src="assets/cards/vendor-neutral-strip.png" alt="One repository contract across AGENTS.md, CLAUDE.md, .cursorrules, Copilot, and Gemini." width="100%">
</p>

## Installation

The stable package is available under npm's `latest` tag. Install it with:

```bash
npm install --save-dev @adameddahmouni/agent-ready
# or
pnpm add --save-dev @adameddahmouni/agent-ready
```

Then run the local binary with `npx agent-ready` or `pnpm exec agent-ready`.
Agent-Ready requires Node.js `>=20.0.0`.

### Development Setup

To work on Agent-Ready itself:

```bash
git clone https://github.com/AdamEddahmouni/agent-ready.git
cd agent-ready
corepack enable   # enables pnpm
pnpm install
pnpm build
```

## Quick start

The commands below assume the npm package is installed. From a source checkout,
replace `agent-ready` with `pnpm cli --`. Requires Node.js `>=20.0.0`.

```bash
# Scaffold a starter contract from your repo
agent-ready init

# Review it, then write it
agent-ready init --write

# Validate the contract
agent-ready validate

# Check your environment
agent-ready doctor

# Generate agent instruction files
agent-ready generate --write

# Run verification
agent-ready verify --execute
agent-ready verify --execute --check-generate --handoff handoff.json --record
```

What this creates in your repository:

- `agent-ready.yaml` — the contract (hand-authored; the file you maintain).
- `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `GEMINI.md` — generated
  instruction files, each carrying a managed-file marker so a re-run of
  `generate --write` updates them safely and never silently overwrites
  hand-authored content.
- `.github/copilot-instructions.md` — generated only if the `copilot`
  adapter is enabled **and** your repository already has a `.github/`
  directory (the generator deliberately does not create directories;
  without one it reports `GENERATE_WRITE_FAILED` and the remediation is
  to create `.github/` or disable the adapter).
- `agent-ready-verify-result.json` — verification evidence, only when
  `verify --execute --record` runs.

To remove the example entirely: delete `agent-ready.yaml` and any
`AGENTS.md`/`CLAUDE.md`/`.cursorrules`/`GEMINI.md`/`copilot-instructions.md`
it generated. Nothing else is modified.

## Specification Goals

**Repository-Owned** — Agent instructions live in the repository, not in
private chats, hidden prompts, or vendor-specific config files.

**Vendor-Neutral** — The standard describes a repository contract without
depending on a specific model, editor, agent, or provider.

**Deterministic** — Validation is repeatable and never requires LLM calls,
API keys, network access, or paid services.

**Human-Reviewable** — Rules are readable by maintainers, contributors,
and reviewers.

**Agent-Usable** — Instructions are structured enough for coding agents
to consume reliably.

**Verification-First** — Agents should not claim completion without
reporting what they ran, what passed, and what changed.

## Project Status

Agent-Ready is **pre-1.0**. The current stable release is `0.6.1` (npm
`latest`, tag `v0.6.1`, a GitHub-verified signed tag). The core contract schema and
CLI are stable enough for evaluation and daily use. Path A (the adoption
funnel: `schema` →
`doctor` → `explain` → `init`) is complete. The eleven v1 commands ship and run
today, including the v0.4 `upgrade` command, the v0.5 architecture and
agent-guidance blocks, and the v0.6 structured handoff evidence and
per-command timeouts. `discover` has since been added as a twelfth command on
the parallel vNext track, alongside the experimental `twin build` and `twin
query` subcommands; none of the three is in the `0.6.1` npm package.

**Direction.** In September 2026 the project selected a vNext design phase — see
[Direction: vNext](#direction-vnext). The v1 contract, the eleven v1
commands, and the adapter-output compatibility corpus are **frozen and still
releasing** ([ADR-0042](docs/decisions/0042-v1-freeze-and-parallel-vnext-surface.md)).
vNext work lands beside them as additive, independently versioned surface. No
control-plane capability exists in code today.

CI runs 1,145 automated tests across 78 test files, exercising the full pipeline
on Ubuntu, Windows, and macOS. Release tags are cut only from a green quality
gate.

See [docs/adoption-and-impact.md](docs/adoption-and-impact.md) for a
verifiable record of Agent-Ready's actual adoption and impact — the project
is early-stage, and no external adoption is currently claimed.

<p align="center">
  <img src="assets/cards/spec-lifecycle.png" alt="Specification lifecycle: Draft → Experimental → Stable → Versioned." width="100%">
</p>

## CI Integration

Adopt the same commands in another repository's CI via the reusable GitHub
composite action. The example below targets the current stable tag:

```yaml
- uses: actions/checkout@9c091bb21b7c1c1d1991bb908d89e4e9dddfe3e0 # v7.0.0
- uses: AdamEddahmouni/agent-ready@v0.6.1 # signed, protected release tag
  with:
    command: verify
    execute: "true"
```

<p align="center">
  <img src="assets/cards/ci-validation-card.png" alt="CI integration: agent-ready verify --execute in a GitHub Actions workflow." width="100%">
</p>

See [docs/specification/ci-integration.md](docs/specification/ci-integration.md)
for the full reference.

## Documentation

- [Specification overview](docs/specification/overview.md)
- [Contract reference](docs/specification/contract-reference.md)
- [CLI reference](docs/specification/cli-reference.md)
- [Diagnostic codes](docs/specification/diagnostics.md)
- [CI integration](docs/specification/ci-integration.md)
- [Path and glob semantics](docs/specification/paths-and-globs.md)
- [Architecture overview](docs/architecture/overview.md)
- [Architecture Decision Records](docs/decisions/README.md)
- [Project standing](docs/project-standing.md)
- [Roadmap](ROADMAP.md) — completed phase history and current non-goals
- [Archived roadmap to 1.0](docs/archive/roadmap-v1.md) — superseded forward release plan, kept as history
- [Adoption guide](docs/adoption-guide.md)
- [Adoption and impact (verified evidence)](docs/adoption-and-impact.md)
- [Threat model](docs/security/threat-model.md)
- [Vision (vNext direction)](VISION.md) — design thesis, not a specification
- [RFC-0001: autonomous software evolution](docs/vnext/RFC-0001-autonomous-software-evolution.md)
- [Landscape](docs/vnext/LANDSCAPE.md) — positioning against adjacent standards
- [Threat model: vNext](docs/security/threat-model-vnext.md) — proposed, unmitigated
- [Archive](docs/archive/README.md) — superseded planning documents

## Dogfooding

Agent-Ready validates itself. This repository's own
[`agent-ready.yaml`](agent-ready.yaml) passes `agent-ready validate`,
and the same CLI commands described above run in CI against this
repository's own contract on every push and pull request. If you want to
see what a fully configured Agent-Ready repository looks like, you're
looking at one.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues should be
reported per [SECURITY.md](SECURITY.md).

## License

Apache License 2.0 — see [LICENSE](LICENSE).
