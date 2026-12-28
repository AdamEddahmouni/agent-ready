import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = join(import.meta.dirname, "../..");

describe("Blood assurance offline boundary and compatibility corpus", () => {
  it("verifies capability pins and byte-exact golden corpus with an independent oracle", () => {
    const output = execFileSync(
      process.execPath,
      [join(repoRoot, "scripts/check-blood-assurance.mjs")],
      {
        cwd: repoRoot,
        encoding: "utf8",
      },
    );
    expect(output).toContain("ok: offline boundary");
    expect(output).toContain(
      "assurance corpus v0 (12 events, 12 blobs, canonical + receipt digests)",
    );
  });
});
