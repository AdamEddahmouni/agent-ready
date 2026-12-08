# ADR-0053: Repository-scope documentation link analysis

- **Status:** Accepted
- **Date:** 2026-12-01
- **Related:** ADR-0008, ADR-0009, ADR-0020, ADR-0031, ADR-0042; issue #08
  (`.freebuff/issues/archive/08-historical-adr-links.md`)

## Context

[ADR-0020](0020-instruction-source-link-analysis.md) added `agent-ready analyze`
as a deterministic, read-only check of the local Markdown links in files a
maintainer explicitly registered under `instructions.sources`. That boundary was
deliberate: inferring a documentation surface without a declaration raises
false-positive and configuration questions the first drift-analysis surface was
not ready to answer.

It also created a blind spot. `analyze` validates explicitly registered
documentation, not the repository's actual documentation surface. Issue #08
recorded the consequence: an independent link check found thirteen broken
relative links in historical ADRs while `analyze` reported `ok: true`.

That evidence has since been acted on outside the command. `main` carries
`tests/integration/documentationLinks.test.ts`, which walks every repository
Markdown file outside the excluded trees and asserts zero broken relative links;
the named ADR links now resolve. The test proves the surface but is not the
product: the only way to get the same answer is to duplicate the test's
traversal, and `agent-ready analyze` still validates only what a maintainer
registered.

The remaining question is therefore narrow: should the command itself be able
to check the repository documentation surface, and under what bounds? It is not
a question about changing the default scope, which [ADR-0042](0042-v1-freeze-and-parallel-vnext-surface.md)
froze for the v1 command surface.

## Decision

### 1. Add an opt-in `--scope repository` to `agent-ready analyze`

`--scope declared` remains the default and behaves exactly as it does today.
`--scope repository` scans the repository's Markdown documentation surface in
addition to any declared `instructions.sources`. The union is de-duplicated:
declared sources keep their declaration order, then discovered files are added
in deterministic path order.

The command still requires an `agent-ready.yaml`. Repository scope changes
which files are analyzed, not how the repository root is discovered. A
contractless mode and a `--root` flag are deliberately deferred; `discover`
already provides contractless repository intelligence, and `analyze` is a
documentation check rather than a second root-selection surface.

### 2. The walk is bounded, deterministic, and read-only

The scan uses `FileSystem.listDirectory` and `FileSystem.stat` only. It never
reads contents during the walk, writes, invokes Git, executes commands, or calls
a model. Symbolic links are never followed, and directory entries are sorted by
name explicitly rather than relying on an implementation's ordering promise.

Default bounds:

| Bound              | Value            |
| ------------------ | ---------------- |
| Directory depth    | 16 levels        |
| Markdown files     | 2,000            |
| Combined file size | 32,000,000 bytes |
| Single file size   | 5,000,000 bytes  |

The single-file bound is the existing `INSTRUCTION_SOURCE_TOO_LARGE` limit from
ADR-0031, reused rather than restated.

### 3. Exclusions are a fixed directory policy

The scan skips `compatibility/`, `examples/`, `dist/`, `coverage/`, and
`node_modules/`, plus every dot-directory except `.github`. The first two are
generated or fixture trees validated by their own corpora against a different
repository root; the rest are build or dependency output. `.github` is kept
because its templates are hand-written repository documentation whose
root-relative links the existing link scanner already ignores.

Exclusion by directory name is chosen over reading `.gitignore` or inspecting
file contents. `.gitignore` describes what Git tracks, not what a maintainer
considers documentation, and a content heuristic would make the surface depend
on bytes the scan has not read yet. Markdown outside an excluded directory is
in scope even when it is generated (for example benchmark reports and
fixtures); the walker does not inspect content to decide.

### 4. Incomplete coverage is explicit, never silent

A scan that hits a bound, skips an oversized file, or cannot inspect a
directory or file reports that fact:

- `DOCUMENTATION_SCAN_TRUNCATED` — warning; one diagnostic per bound that
  fired, with the bound and, where known, the first affected path. A warning
  does not change the exit code, but the JSON result also carries
  `truncated: true` and the reasons.
- `DOCUMENTATION_SCAN_FAILED` — error; a directory or file could not be
  inspected. The scan cannot claim coverage it did not achieve, so this fails
  the command with exit code 2 through the existing mapping in ADR-0008.

Broken links keep the existing diagnostics and error severity. No new
link-diagnostic code is introduced.

### 5. JSON output grows additively

`analyze --json` adds two top-level fields, `scope` and `truncated`, in both
scopes and on contract-load failures (where `truncated` is `false`). The existing `sources`, `linksChecked`, `findings`, and `declaredFiles`
shapes are unchanged, and `--scope declared` produces the same diagnostics and
findings as before. Additive JSON changes are minor-version-safe under
[ADR-0009](0009-pre-1.0-stability-policy.md). Human-readable text is not a
compatibility surface and gains a scope line and, for truncated scans, the
warning diagnostics.

## Alternatives considered

### Make repository scope the default

Rejected. It would change a frozen v1 command's behavior, make previously green
repositories fail on documentation they never registered, and turn a
declaration-driven check into a repository-wide policy without an opt-in. A
maintainer who wants the wider check asks for it.

### Add `--root` and allow `analyze` without a contract

Deferred. It is useful, but it changes the command's prerequisite and
root-selection model, duplicates `discover --root`, and is not needed to close
the registered-documentation gap. It needs its own decision.

### Honour `.gitignore` instead of a fixed exclusion list

Rejected. `.gitignore` answers a different question, varies by checkout state,
and would make the analyzed surface depend on untracked local configuration.
The excluded trees are named explicitly and tested.

### Include `examples/` and `compatibility/`

Rejected. Their links are resolved against the repository roots they emulate,
not this one; they are validated byte-for-byte by the adapter-output and
discovery corpora. Including them would produce findings the project cannot
act on.

### Check only declared sources, as today

Rejected for this increment. It leaves the documented blind spot in place, and
the repository-wide test already demonstrates that the surface can be checked
deterministically without reading prose.

## Consequences

- A maintainer can now get the answer the integration test already proves:
  `agent-ready analyze --scope repository` reports broken repository
  documentation links without registering every file.
- Nothing changes for existing users: the default scope and every existing
  diagnostic are untouched.
- The excluded set and the bounds become public, documented behavior. Changing
  them is a documentation change in this ADR's lineage, not an incidental
  refactor.
- The repository-wide integration test is rewritten to exercise the production
  walker, so the test and the command cannot drift into two different traversal
  policies.
- Contractless analysis and CI/API discovery remain out of scope and keep their
  own decision records ([ADR-0051](0051-defer-ci-api-discovery-from-format-1.md)).

## Reconsideration trigger

Revisit this decision if maintainers need `analyze` to work without a contract
or against an explicit root (the deferred mode), if real repositories show the
excluded-directory policy hiding documentation, or if a truncated
scan becomes common enough that the default bounds need raising. Any change to
a default bound or exclusion must update the scan tests and this record.
