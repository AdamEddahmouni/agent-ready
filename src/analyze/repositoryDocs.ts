import type { Diagnostic } from "../diagnostics/types.js";
import type { FileSystem } from "../filesystem/types.js";
import { FileSystemError } from "../filesystem/types.js";
import { joinPath } from "../filesystem/pathJoin.js";
import { MAX_INSTRUCTION_SOURCE_BYTES } from "./analyzeDocumentation.js";

/**
 * Bounds for the opt-in repository documentation scan. The scan is read-only
 * and deterministic; these limits keep a pathological tree from turning a
 * documentation check into an unbounded traversal. When one fires, the result
 * says so rather than reporting a complete scan (ADR-0053).
 */
export const MAX_DOCUMENTATION_SCAN_DEPTH = 16;
export const MAX_DOCUMENTATION_SCAN_FILES = 2_000;
export const MAX_DOCUMENTATION_SCAN_BYTES = 32_000_000;

/**
 * Directory names whose Markdown is generated or belongs to a different
 * repository root. `compatibility/` and `examples/` are validated by their own
 * corpora; `dist/`, `coverage/`, and `node_modules/` are build or dependency
 * output. See ADR-0053.
 */
const EXCLUDED_DIRECTORY_NAMES: ReadonlySet<string> = new Set([
  "compatibility",
  "coverage",
  "dist",
  "examples",
  "node_modules",
]);

export type DocumentationScanTruncationReason =
  "bytes" | "depth" | "directory-unreadable" | "file-unreadable" | "files" | "oversized-file";

/** Reasons that produce a truncation warning; unreadable paths error instead. */
type DocumentationScanWarningReason = Exclude<
  DocumentationScanTruncationReason,
  "directory-unreadable" | "file-unreadable"
>;

export interface DocumentationScanLimits {
  /** Maximum directory levels below the repository root. */
  readonly maxDepth: number;
  /** Maximum Markdown files included in one scan. */
  readonly maxFiles: number;
  /** Maximum combined size of all included files. */
  readonly maxTotalBytes: number;
  /** Maximum size of a single included file. */
  readonly maxFileBytes: number;
}

export const DEFAULT_DOCUMENTATION_SCAN_LIMITS: DocumentationScanLimits = {
  maxDepth: MAX_DOCUMENTATION_SCAN_DEPTH,
  maxFiles: MAX_DOCUMENTATION_SCAN_FILES,
  maxTotalBytes: MAX_DOCUMENTATION_SCAN_BYTES,
  maxFileBytes: MAX_INSTRUCTION_SOURCE_BYTES,
};

export interface RepositoryDocumentationScan {
  /**
   * Repository-relative `.md` paths, in deterministic depth-first walk order
   * (directory entries are sorted by name).
   */
  readonly files: readonly string[];
  readonly totalBytes: number;
  /**
   * True when the scan did not cover every Markdown file, whether because a
   * bound fired or because a directory or file could not be inspected. A
   * truncated scan is reported, never silently presented as complete.
   */
  readonly truncated: boolean;
  readonly truncationReasons: readonly DocumentationScanTruncationReason[];
  readonly diagnostics: readonly Diagnostic[];
}

interface TruncationDetail {
  readonly path?: string;
}

/**
 * Lists the repository Markdown documentation surface: every `.md` file outside
 * the excluded directories, including generated reports and fixtures that are
 * not under an excluded tree.
 *
 * The walk uses only `FileSystem.listDirectory` and `FileSystem.stat`, so it
 * never reads file contents, writes, executes commands, or follows symbolic
 * links. Directory names are the only exclusion rule: excluding by content
 * (for example a managed-file marker) would make the surface depend on bytes
 * the scan has not read yet.
 */
export async function scanRepositoryDocumentation(
  fs: FileSystem,
  repoRoot: string,
  limits: DocumentationScanLimits = DEFAULT_DOCUMENTATION_SCAN_LIMITS,
): Promise<RepositoryDocumentationScan> {
  const files: string[] = [];
  const diagnostics: Diagnostic[] = [];
  const reasons = new Set<DocumentationScanTruncationReason>();
  const truncationDetails = new Map<DocumentationScanTruncationReason, TruncationDetail>();
  let totalBytes = 0;
  // A mutable record rather than a bare `let`: the walk is recursive, and a
  // captured boolean is narrowed by control-flow analysis in a way that hides
  // the cross-call mutation from readers and type-aware linting.
  const state = { stopped: false };

  function recordTruncation(
    reason: DocumentationScanTruncationReason,
    detail: TruncationDetail = {},
  ): void {
    reasons.add(reason);
    if (!truncationDetails.has(reason)) truncationDetails.set(reason, detail);
  }

  function scanFailedDiagnostic(relativePath: string, summary: string, error: unknown): Diagnostic {
    return {
      code: "DOCUMENTATION_SCAN_FAILED",
      severity: "error",
      summary,
      detail: error instanceof FileSystemError ? error.message : "Unknown file-system error.",
      sourcePath: relativePath.length === 0 ? "." : relativePath,
      remediation:
        "Check filesystem permissions and retry the analysis. The scan cannot claim to cover documentation it could not inspect.",
    };
  }

  async function walk(relativeDirectory: string, depth: number): Promise<void> {
    if (depth > limits.maxDepth) {
      recordTruncation("depth", { path: relativeDirectory });
      return;
    }

    const absoluteDirectory =
      relativeDirectory.length === 0 ? repoRoot : joinPath(repoRoot, relativeDirectory);
    let entries;
    try {
      entries = await fs.listDirectory(absoluteDirectory);
    } catch (error) {
      recordTruncation("directory-unreadable", { path: relativeDirectory });
      diagnostics.push(
        scanFailedDiagnostic(
          relativeDirectory,
          `Failed to scan documentation directory: ${relativeDirectory.length === 0 ? "." : relativeDirectory}`,
          error,
        ),
      );
      return;
    }

    // `FileSystem.listDirectory` already promises deterministic order, but the
    // scan's byte-identical output is a contract, so ordering is made explicit
    // here rather than left to every implementation of the boundary.
    const orderedEntries = [...entries].sort((left, right) =>
      left.name === right.name ? 0 : left.name < right.name ? -1 : 1,
    );

    for (const entry of orderedEntries) {
      if (state.stopped) return;

      // A symbolic link is neither a file nor a directory the scan may claim to
      // have covered, and following one can leave the repository root.
      if (entry.isSymbolicLink) continue;

      const relativePath =
        relativeDirectory.length === 0 ? entry.name : `${relativeDirectory}/${entry.name}`;

      if (entry.isDirectory) {
        if (isExcludedDirectory(entry.name)) continue;
        await walk(relativePath, depth + 1);
        continue;
      }

      if (!entry.isFile || !entry.name.endsWith(".md")) continue;

      let stat;
      try {
        stat = await fs.stat(joinPath(repoRoot, relativePath));
      } catch (error) {
        recordTruncation("file-unreadable", { path: relativePath });
        diagnostics.push(
          scanFailedDiagnostic(
            relativePath,
            `Failed to inspect documentation file: ${relativePath}`,
            error,
          ),
        );
        continue;
      }
      if (!stat?.isFile) continue;

      if (stat.sizeBytes > limits.maxFileBytes) {
        recordTruncation("oversized-file", { path: relativePath });
        continue;
      }

      if (files.length >= limits.maxFiles) {
        recordTruncation("files");
        state.stopped = true;
        return;
      }

      if (totalBytes + stat.sizeBytes > limits.maxTotalBytes) {
        recordTruncation("bytes");
        state.stopped = true;
        return;
      }

      files.push(relativePath);
      totalBytes += stat.sizeBytes;
    }
  }

  await walk("", 0);

  // Warnings are appended in a fixed order after any scan errors, so the
  // diagnostic sequence does not depend on where the traversal stopped.
  for (const reason of [
    "bytes",
    "depth",
    "files",
    "oversized-file",
  ] as const satisfies readonly DocumentationScanWarningReason[]) {
    if (!reasons.has(reason)) continue;
    const detail = truncationDetails.get(reason) ?? {};
    diagnostics.push(truncationDiagnostic(reason, detail, limits));
  }

  return {
    files,
    totalBytes,
    truncated: reasons.size > 0,
    truncationReasons: [...reasons].sort(),
    diagnostics,
  };
}

function isExcludedDirectory(name: string): boolean {
  if (name === ".github") return false;
  if (name.startsWith(".")) return true;
  return EXCLUDED_DIRECTORY_NAMES.has(name);
}

function truncationDiagnostic(
  reason: DocumentationScanWarningReason,
  detail: TruncationDetail,
  limits: DocumentationScanLimits,
): Diagnostic {
  const { summary, bound, metadata } = describeTruncation(reason, detail, limits);
  return {
    code: "DOCUMENTATION_SCAN_TRUNCATED",
    severity: "warning",
    summary: `Documentation scan is incomplete: ${summary}`,
    detail: `The repository documentation scan stopped early (${reason}). The result covers only the files listed in \`sources\`; it is not a claim about every Markdown file in the repository.`,
    ...(detail.path !== undefined && { sourcePath: detail.path }),
    remediation:
      "Narrow the repository documentation surface or raise the scan bound, then re-run `agent-ready analyze --scope repository`.",
    metadata: { reason, bound, ...metadata },
  };
}

function describeTruncation(
  reason: DocumentationScanWarningReason,
  detail: TruncationDetail,
  limits: DocumentationScanLimits,
): { summary: string; bound: string | number; metadata: Record<string, string | number> } {
  switch (reason) {
    case "bytes":
      return {
        summary: `the combined size of scanned Markdown exceeded ${String(limits.maxTotalBytes)} bytes`,
        bound: limits.maxTotalBytes,
        metadata: { maxTotalBytes: limits.maxTotalBytes },
      };
    case "depth":
      return {
        summary: `directories deeper than ${String(limits.maxDepth)} levels were not scanned`,
        bound: limits.maxDepth,
        metadata: {
          maxDepth: limits.maxDepth,
          ...(detail.path !== undefined && { path: detail.path }),
        },
      };
    case "files":
      return {
        summary: `more than ${String(limits.maxFiles)} Markdown files were present`,
        bound: limits.maxFiles,
        metadata: { maxFiles: limits.maxFiles },
      };
    case "oversized-file":
      return {
        summary: `a Markdown file larger than ${String(limits.maxFileBytes)} bytes was skipped`,
        bound: limits.maxFileBytes,
        metadata: {
          maxFileBytes: limits.maxFileBytes,
          ...(detail.path !== undefined && { path: detail.path }),
        },
      };
  }
}
