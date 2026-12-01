import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createTestRepo } from "./testRepo.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cli = join(repoRoot, "dist/cli/index.js");

const CONTRACT = ["version: 1", "project:", "  name: scope-parser", ""].join("\n");

interface CliResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly status: number;
}

function runCli(args: readonly string[], cwd: string): CliResult {
  try {
    const stdout = execFileSync(process.execPath, [cli, ...args], {
      cwd,
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    });
    return { stdout, stderr: "", status: 0 };
  } catch (error) {
    const failure = error as { stdout?: string; stderr?: string; status?: number };
    return {
      stdout: failure.stdout ?? "",
      stderr: failure.stderr ?? "",
      status: failure.status ?? 1,
    };
  }
}

describe("built CLI analyze --scope", () => {
  it.skipIf(!existsSync(cli))("defaults to declared and accepts repository", async () => {
    const repo = await createTestRepo({
      "agent-ready.yaml": CONTRACT,
      "README.md": "See [the guide](docs/guide.md).\n",
      "docs/guide.md": "# Guide\n",
    });
    try {
      const declared = runCli(["analyze", "--json"], repo.root);
      expect(declared.status, declared.stderr).toBe(0);
      expect(JSON.parse(declared.stdout)).toMatchObject({
        ok: true,
        scope: "declared",
        truncated: false,
      });

      const repository = runCli(["analyze", "--json", "--scope", "repository"], repo.root);
      expect(repository.status, repository.stderr).toBe(0);
      expect(JSON.parse(repository.stdout)).toMatchObject({
        ok: true,
        scope: "repository",
        truncated: false,
      });
    } finally {
      await repo.cleanup();
    }
  });

  it.skipIf(!existsSync(cli))("rejects an unknown scope and documents the option", () => {
    const invalid = runCli(["analyze", "--scope", "nonsense"], repoRoot);
    expect(invalid.status).not.toBe(0);
    expect(invalid.stderr).toContain("must be one of: declared, repository");

    const help = runCli(["analyze", "--help"], repoRoot);
    expect(help.status, help.stderr).toBe(0);
    expect(help.stdout).toContain("--scope <scope>");
  });
});
