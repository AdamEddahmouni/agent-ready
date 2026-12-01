import { describe, expect, it } from "vitest";
import {
  DEFAULT_DOCUMENTATION_SCAN_LIMITS,
  scanRepositoryDocumentation,
} from "../../src/analyze/repositoryDocs.js";
import { InMemoryFileSystem } from "../../src/filesystem/inMemoryFileSystem.js";
import { FileSystemError } from "../../src/filesystem/types.js";

function fileSystem(files: Readonly<Record<string, string>>): InMemoryFileSystem {
  const fs = new InMemoryFileSystem("/repo");
  for (const [path, content] of Object.entries(files)) fs.addFile(`/repo/${path}`, content);
  return fs;
}

describe("scanRepositoryDocumentation", () => {
  it("lists the repository Markdown surface deterministically and applies directory exclusions", async () => {
    const fs = fileSystem({
      "README.md": "# Readme\n",
      "docs/b.md": "# B\n",
      "docs/a.md": "# A\n",
      "docs/notes.txt": "not markdown\n",
      "docs/diagram.png": "not text\n",
      ".github/PULL_REQUEST_TEMPLATE.md": "# Template\n",
      ".git/notes.md": "# Git internals\n",
      ".freebuff/issues/01.md": "# Local issue\n",
      "node_modules/pkg/readme.md": "# Dependency\n",
      "examples/example/README.md": "# Example\n",
      "compatibility/adapter-output/readme.md": "# Corpus\n",
      "dist/readme.md": "# Build output\n",
      "coverage/report.md": "# Coverage\n",
      "research/README.md": "# Research\n",
      "runs/run/report/report.md": "# Report\n",
    });

    const scan = await scanRepositoryDocumentation(fs, "/repo");

    expect(scan.files).toEqual([
      ".github/PULL_REQUEST_TEMPLATE.md",
      "README.md",
      "docs/a.md",
      "docs/b.md",
      "research/README.md",
      "runs/run/report/report.md",
    ]);
    expect(scan.truncated).toBe(false);
    expect(scan.truncationReasons).toEqual([]);
    expect(scan.diagnostics).toEqual([]);
    expect(scan.totalBytes).toBeGreaterThan(0);
  });

  it("never follows symbolic links", async () => {
    const fs = fileSystem({
      "README.md": "# Readme\n",
      "docs/real.md": "# Real\n",
    });
    fs.addSymbolicLink("/repo/link.md", "/repo/README.md");
    fs.addSymbolicLink("/repo/docs-link", "/repo/docs");

    const scan = await scanRepositoryDocumentation(fs, "/repo");

    expect(scan.files).toEqual(["README.md", "docs/real.md"]);
    expect(scan.truncated).toBe(false);
  });

  it("reports depth truncation as a warning", async () => {
    const fs = fileSystem({
      "a/b/e.md": "# E\n",
      "a/b/c/d.md": "# D\n",
    });

    const scan = await scanRepositoryDocumentation(fs, "/repo", {
      ...DEFAULT_DOCUMENTATION_SCAN_LIMITS,
      maxDepth: 2,
    });

    expect(scan.files).toEqual(["a/b/e.md"]);
    expect(scan.truncated).toBe(true);
    expect(scan.truncationReasons).toEqual(["depth"]);
    expect(scan.diagnostics).toHaveLength(1);
    expect(scan.diagnostics[0]).toMatchObject({
      code: "DOCUMENTATION_SCAN_TRUNCATED",
      severity: "warning",
      metadata: { reason: "depth", maxDepth: 2, path: "a/b/c" },
    });
  });

  it("reports file-count truncation as a warning", async () => {
    const fs = fileSystem({ "a.md": "# A\n", "b.md": "# B\n" });

    const scan = await scanRepositoryDocumentation(fs, "/repo", {
      ...DEFAULT_DOCUMENTATION_SCAN_LIMITS,
      maxFiles: 1,
    });

    expect(scan.files).toEqual(["a.md"]);
    expect(scan.truncated).toBe(true);
    expect(scan.truncationReasons).toEqual(["files"]);
    expect(scan.diagnostics[0]).toMatchObject({
      code: "DOCUMENTATION_SCAN_TRUNCATED",
      severity: "warning",
      metadata: { reason: "files", maxFiles: 1 },
    });
  });

  it("reports combined-size truncation as a warning", async () => {
    const fs = fileSystem({ "a.md": "1234", "b.md": "12" });

    const scan = await scanRepositoryDocumentation(fs, "/repo", {
      ...DEFAULT_DOCUMENTATION_SCAN_LIMITS,
      maxTotalBytes: 5,
    });

    expect(scan.files).toEqual(["a.md"]);
    expect(scan.totalBytes).toBe(4);
    expect(scan.truncated).toBe(true);
    expect(scan.truncationReasons).toEqual(["bytes"]);
    expect(scan.diagnostics[0]).toMatchObject({
      code: "DOCUMENTATION_SCAN_TRUNCATED",
      severity: "warning",
      metadata: { reason: "bytes", maxTotalBytes: 5 },
    });
  });

  it("skips an oversized Markdown file and names it in the warning", async () => {
    const fs = fileSystem({ "big.md": "1234", "small.md": "12" });

    const scan = await scanRepositoryDocumentation(fs, "/repo", {
      ...DEFAULT_DOCUMENTATION_SCAN_LIMITS,
      maxFileBytes: 3,
    });

    expect(scan.files).toEqual(["small.md"]);
    expect(scan.truncated).toBe(true);
    expect(scan.truncationReasons).toEqual(["oversized-file"]);
    expect(scan.diagnostics[0]).toMatchObject({
      code: "DOCUMENTATION_SCAN_TRUNCATED",
      severity: "warning",
      sourcePath: "big.md",
      metadata: { reason: "oversized-file", maxFileBytes: 3, path: "big.md" },
    });
  });

  it("reports an unreadable directory as an error without claiming coverage", async () => {
    class UnreadableDirectoryFileSystem extends InMemoryFileSystem {
      override async listDirectory(absolutePath: string) {
        if (absolutePath.endsWith("/locked")) {
          throw new FileSystemError("access denied", absolutePath);
        }
        return super.listDirectory(absolutePath);
      }
    }

    const fs = new UnreadableDirectoryFileSystem("/repo");
    fs.addFile("/repo/README.md", "# Readme\n");
    fs.addFile("/repo/locked/notes.md", "# Locked\n");

    const scan = await scanRepositoryDocumentation(fs, "/repo");

    expect(scan.files).toEqual(["README.md"]);
    expect(scan.truncated).toBe(true);
    expect(scan.truncationReasons).toEqual(["directory-unreadable"]);
    expect(scan.diagnostics).toHaveLength(1);
    expect(scan.diagnostics[0]).toMatchObject({
      code: "DOCUMENTATION_SCAN_FAILED",
      severity: "error",
      sourcePath: "locked",
    });
  });

  it("reports an unreadable file as an error without claiming coverage", async () => {
    class UnreadableFileFileSystem extends InMemoryFileSystem {
      override async stat(absolutePath: string) {
        if (absolutePath.endsWith("/broken.md")) {
          throw new FileSystemError("access denied", absolutePath);
        }
        return super.stat(absolutePath);
      }
    }

    const fs = new UnreadableFileFileSystem("/repo");
    fs.addFile("/repo/README.md", "# Readme\n");
    fs.addFile("/repo/broken.md", "# Broken\n");

    const scan = await scanRepositoryDocumentation(fs, "/repo");

    expect(scan.files).toEqual(["README.md"]);
    expect(scan.truncated).toBe(true);
    expect(scan.truncationReasons).toEqual(["file-unreadable"]);
    expect(scan.diagnostics[0]).toMatchObject({
      code: "DOCUMENTATION_SCAN_FAILED",
      severity: "error",
      sourcePath: "broken.md",
    });
  });
});
