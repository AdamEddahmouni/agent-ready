import { describe, expect, it } from "vitest";
import { runAnalyze } from "../../src/cli/commands/analyze.js";
import { ExitCode } from "../../src/diagnostics/exitCodes.js";
import { NodeFileSystem } from "../../src/filesystem/nodeFileSystem.js";
import { FileSystemError } from "../../src/filesystem/types.js";
import { createTestRepo } from "./testRepo.js";

const CONTRACT = ["version: 1", "project:", "  name: scope-example", ""].join("\n");

describe("agent-ready analyze --scope repository", () => {
  it("checks the documentation surface and ignores generated and fixture trees", async () => {
    const repo = await createTestRepo({
      "agent-ready.yaml": CONTRACT,
      "README.md": "See [the missing guide](docs/missing.md).\n",
      "docs/present.md": "# Present\n",
      "examples/broken.md": "See [missing](nowhere.md).\n",
      "compatibility/broken.md": "See [missing](nowhere.md).\n",
      "node_modules/pkg/broken.md": "See [missing](nowhere.md).\n",
      ".github/PULL_REQUEST_TEMPLATE.md": "See [root-relative](/CONTRIBUTING.md).\n",
    });
    try {
      const outcome = await runAnalyze(
        new NodeFileSystem(),
        { json: true, scope: "repository" },
        repo.root,
      );

      expect(outcome.exitCode, outcome.stdout || outcome.stderr).toBe(ExitCode.VALIDATION_FAILED);
      const body = JSON.parse(outcome.stdout) as {
        ok: boolean;
        scope: string;
        truncated: boolean;
        findings: { kind: string; sourcePath: string; resolvedPath: string }[];
        diagnostics: { code: string }[];
      };
      expect(body.ok).toBe(false);
      expect(body.scope).toBe("repository");
      expect(body.truncated).toBe(false);
      expect(body.findings).toEqual([
        expect.objectContaining({
          kind: "broken",
          sourcePath: "README.md",
          resolvedPath: "docs/missing.md",
        }),
      ]);
      expect(body.diagnostics.map((diagnostic) => diagnostic.code)).toEqual([
        "DOCUMENTATION_LINK_BROKEN",
      ]);
    } finally {
      await repo.cleanup();
    }
  });

  it("leaves the default declared scope unchanged", async () => {
    const repo = await createTestRepo({
      "agent-ready.yaml": CONTRACT,
      "README.md": "See [the missing guide](docs/missing.md).\n",
    });
    try {
      const outcome = await runAnalyze(new NodeFileSystem(), { json: true }, repo.root);

      expect(outcome.exitCode, outcome.stdout || outcome.stderr).toBe(ExitCode.SUCCESS);
      const body = JSON.parse(outcome.stdout) as {
        ok: boolean;
        scope: string;
        truncated: boolean;
        sources: unknown[];
        linksChecked: number;
      };
      expect(body).toMatchObject({
        ok: true,
        scope: "declared",
        truncated: false,
        sources: [],
        linksChecked: 0,
      });
    } finally {
      await repo.cleanup();
    }
  });

  it("unions declared sources with discovered files in a deterministic order", async () => {
    const contractWithSource = [
      "version: 1",
      "project:",
      "  name: scope-example",
      "instructions:",
      "  sources:",
      "    - README.md",
      "",
    ].join("\n");
    const repo = await createTestRepo({
      "agent-ready.yaml": contractWithSource,
      "README.md": "See [the guide](docs/guide.md).\n",
      "docs/guide.md": "# Guide\n",
      "docs/other.md": "Back to [readme](../README.md).\n",
    });
    try {
      const first = await runAnalyze(
        new NodeFileSystem(),
        { json: true, scope: "repository" },
        repo.root,
      );
      const second = await runAnalyze(
        new NodeFileSystem(),
        { json: true, scope: "repository" },
        repo.root,
      );

      expect(first.exitCode, first.stdout || first.stderr).toBe(ExitCode.SUCCESS);
      expect(second.stdout).toBe(first.stdout);
      const body = JSON.parse(first.stdout) as {
        scope: string;
        truncated: boolean;
        sources: { path: string }[];
        linksChecked: number;
      };
      expect(body.scope).toBe("repository");
      expect(body.truncated).toBe(false);
      expect(body.sources.map((source) => source.path)).toEqual([
        "README.md",
        "docs/guide.md",
        "docs/other.md",
      ]);
      expect(body.linksChecked).toBe(2);
    } finally {
      await repo.cleanup();
    }
  });

  it("reports a truncated scan as a warning and qualifies the human headline", async () => {
    let deep = "docs";
    for (let index = 0; index < 18; index += 1) deep += `/level-${String(index)}`;
    const repo = await createTestRepo({
      "agent-ready.yaml": CONTRACT,
      "docs/guide.md": "# Guide\n",
      [`${deep}/note.md`]: "# Deep\n",
    });
    try {
      const json = await runAnalyze(
        new NodeFileSystem(),
        { json: true, scope: "repository" },
        repo.root,
      );

      expect(json.exitCode, json.stdout || json.stderr).toBe(ExitCode.SUCCESS);
      const body = JSON.parse(json.stdout) as {
        ok: boolean;
        scope: string;
        truncated: boolean;
        sources: { path: string }[];
        diagnostics: { code: string; severity: string; metadata?: { reason?: string } }[];
      };
      expect(body.ok).toBe(true);
      expect(body.scope).toBe("repository");
      expect(body.truncated).toBe(true);
      expect(body.sources.map((source) => source.path)).toEqual(["docs/guide.md"]);
      expect(body.diagnostics).toEqual([
        expect.objectContaining({
          code: "DOCUMENTATION_SCAN_TRUNCATED",
          severity: "warning",
          metadata: expect.objectContaining({ reason: "depth" }),
        }),
      ]);

      const human = await runAnalyze(
        new NodeFileSystem(),
        { json: false, scope: "repository" },
        repo.root,
      );
      expect(human.exitCode, human.stdout || human.stderr).toBe(ExitCode.SUCCESS);
      expect(human.stdout).toContain("No documentation drift found in the scanned files.");
      expect(human.stdout).toContain("scan truncated: true");
    } finally {
      await repo.cleanup();
    }
  });

  it("fails with exit 2 when a repository directory cannot be inspected", async () => {
    class UnreadableDirectoryFileSystem extends NodeFileSystem {
      override async listDirectory(absolutePath: string) {
        if (absolutePath.endsWith("/locked")) {
          throw new FileSystemError("access denied", absolutePath);
        }
        return super.listDirectory(absolutePath);
      }
    }

    const repo = await createTestRepo({
      "agent-ready.yaml": CONTRACT,
      "docs/guide.md": "# Guide\n",
      "docs/locked/notes.md": "# Notes\n",
    });
    try {
      const outcome = await runAnalyze(
        new UnreadableDirectoryFileSystem(),
        { json: true, scope: "repository" },
        repo.root,
      );

      expect(outcome.exitCode, outcome.stdout || outcome.stderr).toBe(ExitCode.CONTRACT_NOT_FOUND);
      const body = JSON.parse(outcome.stdout) as {
        ok: boolean;
        scope: string;
        truncated: boolean;
        diagnostics: { code: string; severity: string }[];
      };
      expect(body.ok).toBe(false);
      expect(body.scope).toBe("repository");
      expect(body.truncated).toBe(true);
      expect(body.diagnostics).toEqual([
        expect.objectContaining({
          code: "DOCUMENTATION_SCAN_FAILED",
          severity: "error",
        }),
      ]);
    } finally {
      await repo.cleanup();
    }
  });

  it("includes the requested scope in a contract-load failure envelope", async () => {
    const repo = await createTestRepo({ "README.md": "# Readme\n" });
    try {
      const outcome = await runAnalyze(
        new NodeFileSystem(),
        { json: true, scope: "repository" },
        repo.root,
      );

      expect(outcome.exitCode, outcome.stdout || outcome.stderr).toBe(ExitCode.CONTRACT_NOT_FOUND);
      const body = JSON.parse(outcome.stdout) as {
        ok: boolean;
        scope: string;
        truncated: boolean;
        diagnostics: { code: string }[];
      };
      expect(body.ok).toBe(false);
      expect(body.scope).toBe("repository");
      expect(body.truncated).toBe(false);
      expect(body.diagnostics.map((diagnostic) => diagnostic.code)).toContain("CONTRACT_NOT_FOUND");
    } finally {
      await repo.cleanup();
    }
  });

  it("reports the scope in human output", async () => {
    const repo = await createTestRepo({
      "agent-ready.yaml": CONTRACT,
      "docs/guide.md": "# Guide\n",
    });
    try {
      const outcome = await runAnalyze(
        new NodeFileSystem(),
        { json: false, scope: "repository" },
        repo.root,
      );

      expect(outcome.exitCode, outcome.stdout || outcome.stderr).toBe(ExitCode.SUCCESS);
      expect(outcome.stdout).toContain("scope: repository");
      expect(outcome.stdout).toContain("documentation files checked: 1");
    } finally {
      await repo.cleanup();
    }
  });
});
