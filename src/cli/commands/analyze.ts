import {
  analyzeDeclaredMarkdownFiles,
  analyzeDocumentation,
} from "../../analyze/analyzeDocumentation.js";
import { scanRepositoryDocumentation } from "../../analyze/repositoryDocs.js";
import { loadContract } from "../../contract/pipeline.js";
import { resolveExitCode } from "../../diagnostics/exitCodes.js";
import { renderDiagnosticsHuman } from "../../diagnostics/humanRender.js";
import { renderDiagnosticsJson } from "../../diagnostics/jsonRender.js";
import type { Diagnostic } from "../../diagnostics/types.js";
import type { FileSystem } from "../../filesystem/types.js";
import type { CliOutcome } from "./validate.js";

/** Which documentation surface `analyze` checks. See ADR-0053. */
export type AnalyzeScope = "declared" | "repository";

export interface AnalyzeArgs {
  readonly json: boolean;
  readonly config?: string;
  /**
   * `declared` (default) checks only `instructions.sources`.
   * `repository` additionally scans the repository Markdown documentation
   * surface with the bounded walker in
   * `src/analyze/repositoryDocs.ts`.
   */
  readonly scope?: AnalyzeScope;
}

/**
 * Checks documentation for deterministic link drift. Never writes files,
 * invokes Git, or executes contract-declared commands.
 */
export async function runAnalyze(
  fs: FileSystem,
  args: AnalyzeArgs,
  startDir?: string,
): Promise<CliOutcome> {
  const result = await loadContract({
    fs,
    startDir,
    ...(args.config !== undefined && { explicitConfigPath: args.config }),
  });
  if (!result.ok) {
    return finish(args, result.diagnostics, {
      scope: args.scope ?? "declared",
      truncated: false,
    });
  }

  const { contract, contractPath, repoRoot } = result.value;
  const scope = args.scope ?? "declared";
  const scan = scope === "repository" ? await scanRepositoryDocumentation(fs, repoRoot) : undefined;
  const sources =
    scan === undefined
      ? contract.instructions.sources
      : mergeDocumentationSources(contract.instructions.sources, scan.files);
  const analysis = await analyzeDocumentation(fs, repoRoot, sources);
  const declaredFiles = await analyzeDeclaredMarkdownFiles(fs, repoRoot, [
    ...contract.architecture.keyDecisions.map((decision, index) => ({
      kind: "architecture-decision" as const,
      path: decision.file,
      field: `/architecture/key_decisions/${String(index)}/file`,
    })),
    ...contract.agents.contextFiles.map((path, index) => ({
      kind: "agent-context" as const,
      path,
      field: `/agents/context_files/${String(index)}`,
    })),
  ]);
  const diagnostics: Diagnostic[] = [
    ...result.diagnostics,
    ...(scan?.diagnostics ?? []),
    ...analysis.diagnostics,
    ...declaredFiles.diagnostics,
  ];
  return finish(args, diagnostics, {
    contractPath,
    repoRoot,
    scope,
    truncated: scan?.truncated ?? false,
    sources: analysis.sources,
    linksChecked: analysis.linksChecked,
    findings: analysis.findings,
    declaredFiles: declaredFiles.files,
  });
}

/**
 * Declared sources keep their declaration order; discovered files follow in
 * the walker's deterministic order. De-duplication matters because a declared
 * source is usually also part of the walked surface.
 */
function mergeDocumentationSources(
  declared: readonly string[],
  discovered: readonly string[],
): readonly string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const path of [...declared, ...discovered]) {
    if (seen.has(path)) continue;
    seen.add(path);
    merged.push(path);
  }
  return merged;
}

interface AnalyzeContext {
  readonly contractPath?: string;
  readonly repoRoot?: string;
  readonly scope?: AnalyzeScope;
  readonly truncated?: boolean;
  readonly sources?: readonly { path: string; linksChecked: number }[];
  readonly linksChecked?: number;
  readonly findings?: readonly {
    kind: "broken" | "outside-repository";
    sourcePath: string;
    destination: string;
    resolvedPath?: string;
    line: number;
    column: number;
  }[];
  readonly declaredFiles?: readonly { kind: string; path: string; exists: boolean }[];
}

function finish(
  args: AnalyzeArgs,
  diagnostics: readonly Diagnostic[],
  context: AnalyzeContext = {},
): CliOutcome {
  const exitCode = resolveExitCode(diagnostics);
  const ok = !diagnostics.some((diagnostic) => diagnostic.severity === "error");
  const scope = context.scope ?? "declared";

  if (args.json) {
    return {
      exitCode,
      stdout:
        JSON.stringify(
          {
            ok,
            ...(context.contractPath !== undefined && { contractPath: context.contractPath }),
            ...(context.repoRoot !== undefined && { repoRoot: context.repoRoot }),
            ...(context.scope !== undefined && { scope: context.scope }),
            ...(context.truncated !== undefined && { truncated: context.truncated }),
            ...(context.sources !== undefined && { sources: context.sources }),
            ...(context.linksChecked !== undefined && { linksChecked: context.linksChecked }),
            ...(context.findings !== undefined && { findings: context.findings }),
            ...(context.declaredFiles !== undefined && { declaredFiles: context.declaredFiles }),
            diagnostics: renderDiagnosticsJson(diagnostics),
          },
          null,
          2,
        ) + "\n",
      stderr: "",
    };
  }

  if (ok) {
    const lines = [
      context.truncated === true
        ? "No documentation drift found in the scanned files."
        : "No documentation drift found.",
      `  scope: ${scope}`,
      `  ${
        scope === "repository" ? "documentation files checked" : "instruction sources checked"
      }: ${String(context.sources?.length ?? 0)}`,
      `  local links checked: ${String(context.linksChecked ?? 0)}`,
      `  declared architecture/context files checked: ${String(context.declaredFiles?.length ?? 0)}`,
    ];
    if (context.truncated === true) {
      lines.push("  scan truncated: true (see diagnostics)");
    }
    if (diagnostics.length > 0) lines.push("", renderDiagnosticsHuman(diagnostics));
    return { exitCode, stdout: lines.join("\n") + "\n", stderr: "" };
  }

  return { exitCode, stdout: "", stderr: renderDiagnosticsHuman(diagnostics) + "\n" };
}
