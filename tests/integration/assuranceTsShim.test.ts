import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canonicalize,
  GENESIS_ROOT,
  parseStrictJson,
  verifyCorpus,
} from "../../scripts/assurance/tsShim.js";

const corpusDir = join(import.meta.dirname, "../../compatibility/assurance/v0");

const copyCorpus = (): string => {
  const dst = mkdtempSync(join(tmpdir(), "ar-ts-conformance-"));
  const copy = (rel: string): void => {
    const target = join(dst, rel);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, readFileSync(join(corpusDir, rel)));
  };
  for (const file of [
    "canonical-vector.ndjson",
    "expected-canonical.json",
    "expected-receipt.json",
    "manifest.json",
    "demo-bundle/manifest.json",
    "demo-bundle/events/000001.ndjson",
  ]) {
    copy(file);
  }
  for (const name of readdirSync(join(corpusDir, "demo-bundle/blobs/sha256"))) {
    copy(join("demo-bundle/blobs/sha256", name));
  }
  return dst;
};

describe("TypeScript assurance conformance shim", () => {
  it("verifies the full v0 corpus independently of Blood internals", () => {
    const result = verifyCorpus(corpusDir);
    expect(result.problems).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.checks.length).toBeGreaterThanOrEqual(30);
  });

  it("rejects duplicate keys, floats, and leading zeros in strict JSON", () => {
    expect(() => parseStrictJson('{"a":1,"a":2}')).toThrow(/duplicate-key/);
    expect(() => parseStrictJson('{"a":1.5}')).toThrow(/non-integer/);
    expect(() => parseStrictJson('{"a":01}')).toThrow(/leading-zero/);
    expect(canonicalize({ b: 2, a: [1, true, null] })).toBe('{"a":[1,true,null],"b":2}');
  });

  it("detects a tampered segment chain", () => {
    const dir = copyCorpus();
    const segmentPath = join(dir, "demo-bundle/events/000001.ndjson");
    const lines = readFileSync(segmentPath, "utf8").split("\n").filter(Boolean);
    const first = lines[0] ?? "";
    const parts = first.split(" ");
    lines[0] = `${parts[0] ?? ""} ${GENESIS_ROOT} ${parts[2] ?? ""}`; // keep event digest, break chain
    writeFileSync(segmentPath, `${lines.join("\n")}\n`);
    const result = verifyCorpus(dir);
    expect(result.ok).toBe(false);
    expect(result.problems).toContain("line-1-chain-digest");
  });

  it("detects a missing CAS blob and a forged receipt body", () => {
    const dir = copyCorpus();
    const manifest = JSON.parse(readFileSync(join(dir, "demo-bundle/manifest.json"), "utf8")) as {
      artifacts: { path: string }[];
    };
    const firstArtifact = manifest.artifacts[0];
    if (!firstArtifact) throw new Error("missing artifact in corpus manifest");
    unlinkSync(join(dir, "demo-bundle", firstArtifact.path));
    expect(verifyCorpus(dir).problems.some((p) => p.startsWith("missing-blob:"))).toBe(true);

    const receiptPath = join(dir, "expected-receipt.json");
    writeFileSync(
      receiptPath,
      readFileSync(receiptPath, "utf8").replace('"no enforcement claim"', '"forged"'),
    );
    expect(verifyCorpus(dir).problems).toContain("receipt-body-digest");
  });
});
