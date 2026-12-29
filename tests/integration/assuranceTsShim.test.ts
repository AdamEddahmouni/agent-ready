import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  canonicalize,
  digest,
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
    "manifest.json",
    "expected-verdicts.json",
    "canonical-vector.ndjson",
    "expected-canonical.json",
    "expected-receipt.json",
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

const rechain = (lines: string[]): { segment: string; root: string } => {
  let prev = GENESIS_ROOT;
  const out: string[] = [];
  for (const ev of lines) {
    const d = digest(Buffer.from(ev, "utf8"));
    const c = digest(Buffer.from(`${prev}:${d}`, "utf8"));
    out.push(`${d} ${c} ${ev}`);
    prev = c;
  }
  return { segment: `${out.join("\n")}\n`, root: prev };
};

const resignReceipt = (dir: string, mutate: (body: string) => string): void => {
  const path = join(dir, "expected-receipt.json");
  const raw = readFileSync(path, "utf8");
  const start = raw.indexOf('"body":') + '"body":'.length;
  const end = raw.indexOf(',"receipt_digest":');
  const body = mutate(raw.slice(start, end).trim());
  writeFileSync(path, `{"body":${body},"receipt_digest":"${digest(Buffer.from(body, "utf8"))}"}\n`);
};

describe("TypeScript assurance conformance shim", () => {
  it("verifies the full v0 corpus independently of Blood internals", () => {
    const result = verifyCorpus(corpusDir);
    expect(result.problems).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.checks.length).toBeGreaterThanOrEqual(60);
  });

  it("rejects duplicate keys, floats, leading zeros, and negative integers", () => {
    expect(() => parseStrictJson('{"a":1,"a":2}')).toThrow(/duplicate-key/);
    expect(() => parseStrictJson('{"a":1.5}')).toThrow(/non-integer/);
    expect(() => parseStrictJson('{"a":01}')).toThrow(/leading-zero/);
    expect(() => parseStrictJson('{"a":-1}')).toThrow(/unexpected-token|expected-unsigned-integer/);
    expect(() => parseStrictJson('{"a":-0}')).toThrow(/unexpected-token|expected-unsigned-integer/);
    expect(canonicalize({ b: 2, a: [1, true, null] })).toBe('{"a":[1,true,null],"b":2}');
    expect(canonicalize("a\uD800b")).toBe('"a\uFFFDb"');
  });

  it("detects a tampered segment chain and negative event integers", () => {
    const dir = copyCorpus();
    const segmentPath = join(dir, "demo-bundle/events/000001.ndjson");
    const lines = readFileSync(segmentPath, "utf8").split("\n").filter(Boolean);
    const first = lines[0] ?? "";
    const parts = first.split(" ");
    lines[0] = `${parts[0] ?? ""} ${GENESIS_ROOT} ${parts[2] ?? ""}`; // keep event digest, break chain
    writeFileSync(segmentPath, `${lines.join("\n")}\n`);
    expect(verifyCorpus(dir).problems).toContain("line-1-chain-digest");

    // Re-chain with a negative integer in event 1: Blood rejects this as non-canonical.
    const events = lines.map((l) =>
      (l.split(" ")[2] ?? "").replace('"logical_time":0', '"logical_time":-1'),
    );
    const rechained = rechain(events);
    writeFileSync(segmentPath, rechained.segment);
    const manifestPath = join(dir, "demo-bundle/manifest.json");
    writeFileSync(
      manifestPath,
      readFileSync(manifestPath, "utf8").replace(
        GENESIS_ROOT === ""
          ? "x"
          : "sha256:bb3de69a7fd142d47c2ce72deccae30246a2a371e09973e8f34b28b3e3ab29fc",
        rechained.root,
      ),
    );
    expect(verifyCorpus(dir).problems.some((p) => p.includes("line-1-strict-json"))).toBe(true);
  });

  it("detects missing CAS blob, corrupt UTF-8 blob, and artifact path traversal", () => {
    const dir = copyCorpus();
    const manifestPath = join(dir, "demo-bundle/manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      artifacts: { digest: string; path: string }[];
    };
    const firstArtifact = manifest.artifacts[0];
    if (!firstArtifact) throw new Error("missing artifact in corpus manifest");
    const originalContent = readFileSync(join(dir, "demo-bundle", firstArtifact.path));
    unlinkSync(join(dir, "demo-bundle", firstArtifact.path));
    expect(verifyCorpus(dir).problems.some((p) => p.startsWith("blob-read:"))).toBe(true);

    copySafe(dir, firstArtifact.path, firstArtifact.digest, originalContent);
    expect(verifyCorpus(dir).problems.some((p) => p.startsWith("safe-blob-path:"))).toBe(true);

    const dir2 = copyCorpus();
    const blobPath = join(dir2, "demo-bundle", firstArtifact.path);
    writeFileSync(blobPath, Buffer.from([0xff, 0xfe, 0x00]));
    expect(
      verifyCorpus(dir2).problems.some(
        (p) => p.startsWith("blob-read:") && p.includes("invalid-utf8"),
      ),
    ).toBe(true);
  });

  it("rejects a re-sealed forged receipt body claiming PASS", () => {
    const dir = copyCorpus();
    resignReceipt(dir, (body) =>
      body.replace(
        '"verdict":"INCONCLUSIVE","verifier_digest"',
        '"verdict":"PASS","verifier_digest"',
      ),
    );
    expect(verifyCorpus(dir).problems).toContain("receipt-verdict-binding");
    resignReceipt(dir, (body) => body.replace('"verdict":"INCONCLUSIVE"', '"verdict":"PASS"'));
    expect(verifyCorpus(dir).problems).toContain("receipt-enforcement-gating");
  });

  it("rejects an empty sealed segment and non-sealed manifest status", () => {
    const dir = copyCorpus();
    writeFileSync(join(dir, "demo-bundle/events/000001.ndjson"), "");
    const manifestPath = join(dir, "demo-bundle/manifest.json");
    writeFileSync(
      manifestPath,
      readFileSync(manifestPath, "utf8")
        .replace('"event_count":12', '"event_count":0')
        .replace('"status":"sealed"', '"status":"draft"')
        .replace(
          "sha256:bb3de69a7fd142d47c2ce72deccae30246a2a371e09973e8f34b28b3e3ab29fc",
          GENESIS_ROOT,
        )
        .replace('"artifacts":', '"artifacts_backup":'),
    );
    const result = verifyCorpus(dir);
    expect(result.problems).toContain("empty-segment-rejected");
    expect(result.problems).toContain("bundle-nonempty-segment-required");
    expect(result.problems).toContain("bundle-manifest-sealed");
    expect(result.ok).toBe(false);
  });
});

const copySafe = (
  dir: string,
  originalPath: string,
  artifactDigest: string,
  content: Buffer,
): void => {
  const hex = artifactDigest.split(":")[1] ?? "";
  const badPath = `../../outside-${hex}`;
  writeFileSync(join(dir, "outside-blob"), content);
  const manifestPath = join(dir, "demo-bundle/manifest.json");
  const raw = readFileSync(manifestPath, "utf8");
  writeFileSync(manifestPath, raw.replace(`"path":"${originalPath}"`, `"path":"${badPath}"`));
};
