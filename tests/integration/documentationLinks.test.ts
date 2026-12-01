import { describe, expect, it } from "vitest";
import { analyzeDocumentation } from "../../src/analyze/analyzeDocumentation.js";
import { scanRepositoryDocumentation } from "../../src/analyze/repositoryDocs.js";
import { NodeFileSystem } from "../../src/filesystem/nodeFileSystem.js";
import { createTestRepo } from "./testRepo.js";

const repoRoot = process.cwd();

/**
 * This suite exercises the production walker rather than re-implementing its
 * exclusion policy. If the walker and the documentation surface disagree, the
 * command is wrong; a separate traversal here would hide that.
 */
describe("hand-written documentation links", () => {
  it("scans the repository surface and reports no broken relative links", async () => {
    const scan = await scanRepositoryDocumentation(new NodeFileSystem(), repoRoot);
    expect(scan.truncated).toBe(false);
    expect(scan.truncationReasons).toEqual([]);
    expect(scan.diagnostics).toEqual([]);
    expect(scan.files).toContain("README.md");
    expect(scan.files).toContain("docs/decisions/0021-cli-package-maturity-direction.md");

    const result = await analyzeDocumentation(new NodeFileSystem(), repoRoot, scan.files);
    expect(result.diagnostics.map((diagnostic) => diagnostic.summary)).toEqual([]);
    expect(result.linksChecked).toBeGreaterThan(300);
  });

  it("excludes generated adapter output and fixtures from that surface", async () => {
    const scan = await scanRepositoryDocumentation(new NodeFileSystem(), repoRoot);
    expect(scan.files.some((path) => path.startsWith("compatibility/"))).toBe(false);
    expect(scan.files.some((path) => path.startsWith("examples/"))).toBe(false);
    expect(scan.files.some((path) => path.startsWith("dist/"))).toBe(false);
    expect(scan.files.some((path) => path.startsWith("node_modules/"))).toBe(false);
  });

  it("fails on a deliberately broken relative link", async () => {
    const repo = await createTestRepo({
      "README.md": "See [the missing guide](docs/missing.md).\n",
    });
    try {
      const fs = new NodeFileSystem();
      const scan = await scanRepositoryDocumentation(fs, repo.root);
      const result = await analyzeDocumentation(fs, repo.root, scan.files);
      expect(result.findings).toEqual([
        expect.objectContaining({ kind: "broken", resolvedPath: "docs/missing.md" }),
      ]);
      expect(result.diagnostics.map((diagnostic) => diagnostic.code)).toEqual([
        "DOCUMENTATION_LINK_BROKEN",
      ]);
    } finally {
      await repo.cleanup();
    }
  });
});
