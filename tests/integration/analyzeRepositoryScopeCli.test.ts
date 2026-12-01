import { describe, expect, it } from "vitest";
import { runAnalyze } from "../../src/cli/commands/analyze.js";
import { ExitCode } from "../../src/diagnostics/exitCodes.js";
import { NodeFileSystem } from "../../src/filesystem/nodeFileSystem.js";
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
