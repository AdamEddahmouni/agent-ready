// Independent TypeScript conformance shim for the Agent-Ready assurance corpus v0.
// Does not import Blood internals; implements the canonical codec, hash-linked
// segment chain, CAS blobs, and receipt integrity from the published specs.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TextDecoder } from "node:util";

export interface JsonObject {
  [key: string]: JsonValue;
}

export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;

export const GENESIS_ROOT = "0".repeat(64);
export const sha256Hex = (text: string | Buffer): string =>
  createHash("sha256").update(text).digest("hex");
export const digest = (text: string | Buffer): string => `sha256:${sha256Hex(text)}`;
export const BLOB_PATH_RE = /^blobs\/sha256\/[0-9a-f]{64}$/u;

/** Reject invalid UTF-8 bytes instead of silently substituting U+FFFD. */
export function readUtf8Strict(path: string): string {
  const buf = readFileSync(path);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    throw new Error("invalid-utf8");
  }
  if (!Buffer.from(text, "utf8").equals(buf)) throw new Error("invalid-utf8");
  return text;
}

/** Minimal strict JSON parser: unsigned integers only, no duplicate keys, no exponent/float. */
export function parseStrictJson(raw: string): JsonValue {
  let i = 0;
  const fail = (reason: string): never => {
    throw new Error(`strict-json:${reason}@${i}`);
  };
  const ws = (): void => {
    while (
      i < raw.length &&
      (raw[i] === " " || raw[i] === "\t" || raw[i] === "\n" || raw[i] === "\r")
    )
      i++;
  };
  const str = (): string => {
    if (raw[i] !== '"') fail("expected-string");
    i++;
    let out = "";
    while (i < raw.length) {
      const c = raw.charAt(i);
      if (c === '"') {
        i++;
        return out;
      }
      if (c === "\\") {
        i++;
        const e = raw[i];
        if (e === '"') out += '"';
        else if (e === "\\") out += "\\";
        else if (e === "/") out += "/";
        else if (e === "b") out += "\b";
        else if (e === "f") out += "\f";
        else if (e === "n") out += "\n";
        else if (e === "r") out += "\r";
        else if (e === "t") out += "\t";
        else if (e === "u") {
          const hex = raw.slice(i + 1, i + 5);
          if (!/^[0-9a-fA-F]{4}$/u.test(hex)) fail("bad-unicode-escape");
          out += String.fromCharCode(parseInt(hex, 16));
          i += 4;
        } else fail("bad-escape");
        i++;
        continue;
      }
      if (c.charCodeAt(0) < 0x20) fail("control-char");
      out += c;
      i++;
    }
    return fail("unterminated-string");
  };
  const num = (): number => {
    const start = i;
    if (raw[i] === "0") {
      i++;
      if (/[0-9]/u.test(raw[i] ?? "")) fail("leading-zero");
    } else if (/[1-9]/u.test(raw[i] ?? "")) {
      while (/[0-9]/u.test(raw[i] ?? "")) i++;
    } else fail("expected-unsigned-integer");
    if (raw[i] === "." || raw[i] === "e" || raw[i] === "E") fail("non-integer");
    const n = Number(raw.slice(start, i));
    if (!Number.isSafeInteger(n)) fail("integer-overflow");
    return n;
  };
  const value = (): JsonValue => {
    ws();
    const c = raw.charAt(i);
    if (c === "{") {
      i++;
      const out: Record<string, JsonValue> = Object.create(null) as Record<string, JsonValue>;
      ws();
      if (raw[i] === "}") {
        i++;
        return out;
      }
      for (;;) {
        ws();
        const key = str();
        if (Object.prototype.hasOwnProperty.call(out, key)) fail("duplicate-key");
        ws();
        if (raw[i] !== ":") fail("expected-colon");
        i++;
        out[key] = value();
        ws();
        if (raw[i] === ",") {
          i++;
          continue;
        }
        if (raw[i] === "}") {
          i++;
          return out;
        }
        return fail("expected-comma-or-brace");
      }
    }
    if (c === "[") {
      i++;
      const out: JsonValue[] = [];
      ws();
      if (raw[i] === "]") {
        i++;
        return out;
      }
      for (;;) {
        out.push(value());
        ws();
        if (raw[i] === ",") {
          i++;
          continue;
        }
        if (raw[i] === "]") {
          i++;
          return out;
        }
        return fail("expected-comma-or-bracket");
      }
    }
    if (c === '"') return str();
    if (raw.startsWith("null", i)) {
      i += 4;
      return null;
    }
    if (raw.startsWith("true", i)) {
      i += 4;
      return true;
    }
    if (raw.startsWith("false", i)) {
      i += 5;
      return false;
    }
    if (/[0-9]/.test(c)) return num();
    return fail("unexpected-token");
  };
  const parsed = value();
  ws();
  if (i !== raw.length) fail("trailing-data");
  return parsed;
}

const replaceLoneSurrogates = (s: string): string =>
  s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/gu, "\uFFFD");

/** Canonical UTF-8 JSON: sorted keys by UTF-8 bytes, minimal escaping, unsigned integers only. */
export function canonicalize(value: JsonValue): string {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error("non-canonical-number");
    return String(value);
  }
  if (typeof value === "string") return JSON.stringify(replaceLoneSurrogates(value));
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;
  const keys = Object.keys(value).sort((a, b) =>
    Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8")),
  );
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k] ?? null)}`).join(",")}}`;
}

export interface ConformanceResult {
  ok: boolean;
  checks: string[];
  problems: string[];
}

interface CorpusManifest {
  corpus: string;
  vectors: {
    canonical: { expected: string };
    sealed_bundle: { path: string; root_digest: string; event_count: number; status: string };
    expected_receipt: { path: string; verdict: string; outcomes_digest: string };
  };
}

interface ExpectedVerdicts {
  corpus: string;
  commands: {
    normalize: { digest: string; exit_code: number };
    bundle_inspect: { verdict: string; events: number; root_digest: string; exit_code: number };
    replay: { verdict: string; replay_digest: string; exit_code: number };
    verify: { verdict: string; outcomes_digest: string; session_digest: string; exit_code: number };
    receipt_verify: { receipt_integrity: string; assurance_verdict: string; exit_code: number };
  };
}

interface BundleManifest {
  schema: string;
  status: string;
  segment: string;
  event_count: number;
  root_digest: string;
  capture?: Record<string, unknown>;
  artifacts?: { digest: string; path: string }[];
}

interface SegmentEvent {
  sequence: number;
  event_id: string;
}

interface ReceiptBody {
  receipt_schema: string;
  signature: unknown;
  verifier_independence: string;
  base_digest: string;
  verdict: string;
  outcomes_digest: string;
  session_digest: string;
  profile_digest: string;
  checks: { id: string; verdict: string }[];
  limitations: string[];
}

export function verifyCorpus(corpusDir: string): ConformanceResult {
  const checks: string[] = [];
  const problems: string[] = [];
  const check = (cond: boolean, message: string): void => {
    if (cond) checks.push(message);
    else problems.push(message);
  };

  const corpusManifest = JSON.parse(
    readUtf8Strict(join(corpusDir, "manifest.json")),
  ) as CorpusManifest;
  const expectedVerdicts = JSON.parse(
    readUtf8Strict(join(corpusDir, "expected-verdicts.json")),
  ) as ExpectedVerdicts;
  check(corpusManifest.corpus === "agent-ready.assurance-corpus/0", "corpus-manifest-schema");
  check(expectedVerdicts.corpus === corpusManifest.corpus, "expected-verdicts-corpus-match");
  check(corpusManifest.vectors.sealed_bundle.status === "sealed", "corpus-manifest-bundle-status");

  // 1. Canonical vector from strict parse.
  const vectorRaw = readUtf8Strict(join(corpusDir, "canonical-vector.ndjson")).trim();
  const expectedCanonical = JSON.parse(
    readUtf8Strict(join(corpusDir, "expected-canonical.json")),
  ) as {
    canonical: string;
    digest: string;
  };
  try {
    const canonical = canonicalize(parseStrictJson(vectorRaw));
    check(canonical === expectedCanonical.canonical, "canonical-vector-bytes");
    check(
      digest(Buffer.from(canonical, "utf8")) === expectedCanonical.digest,
      "canonical-vector-digest",
    );
    check(
      expectedCanonical.digest === expectedVerdicts.commands.normalize.digest,
      "canonical-digest-vs-expected-verdicts",
    );
  } catch (e) {
    problems.push(`canonical-vector-error:${String(e)}`);
  }

  // 2. Sealed bundle chain, sequence, manifest root, CAS blobs.
  const bundleDir = join(corpusDir, corpusManifest.vectors.sealed_bundle.path);
  const manifestRaw = readUtf8Strict(join(bundleDir, "manifest.json"));
  let manifest: BundleManifest | null = null;
  try {
    manifest = parseStrictJson(manifestRaw) as unknown as BundleManifest;
    check(manifest.schema === "agent-ready.bundle/0.1", "bundle-manifest-schema");
    check(manifest.status === "sealed", "bundle-manifest-sealed");
    check(manifest.segment === "events/000001.ndjson", "bundle-manifest-segment");
    check(typeof manifest.capture === "object", "bundle-manifest-capture");
    check(manifest.event_count > 0, "bundle-nonempty-segment-required");
  } catch (e) {
    problems.push(`bundle-manifest-strict-json:${String(e)}`);
  }
  const segment = readUtf8Strict(join(bundleDir, "events/000001.ndjson"));
  const lines = segment.split("\n").filter((l) => l.length > 0);
  if (manifest) {
    check(lines.length === manifest.event_count, "event-count");
    check(lines.length > 0, "empty-segment-rejected");
  }
  check(segment.endsWith("\n") || lines.length === 0, "segment-newline-terminated");

  let prev = GENESIS_ROOT;
  const ids = new Set<string>();
  let chainOk = true;
  for (let i = 0; i < lines.length; i++) {
    const parts = (lines[i] ?? "").split(" ");
    const [evDigest = "", chainDigest = "", evRaw = ""] = parts;
    if (parts.length !== 3) {
      chainOk = false;
      problems.push(`line-${i + 1}-field-count`);
      continue;
    }
    if (digest(Buffer.from(evRaw, "utf8")) !== evDigest) {
      chainOk = false;
      problems.push(`line-${i + 1}-event-digest`);
    }
    if (digest(Buffer.from(`${prev}:${evDigest}`, "utf8")) !== chainDigest) {
      chainOk = false;
      problems.push(`line-${i + 1}-chain-digest`);
    }
    try {
      const ev = parseStrictJson(evRaw) as unknown as SegmentEvent;
      if (ev.sequence !== i + 1) {
        chainOk = false;
        problems.push(`line-${i + 1}-sequence`);
      }
      if (ids.has(ev.event_id)) {
        chainOk = false;
        problems.push(`line-${i + 1}-duplicate-event-id`);
      }
      ids.add(ev.event_id);
    } catch (e) {
      chainOk = false;
      problems.push(`line-${i + 1}-strict-json:${String(e)}`);
    }
    prev = chainDigest;
  }
  check(chainOk, "hash-linked-chain-and-sequence");
  if (manifest) check(prev === manifest.root_digest, "manifest-root-digest");
  check(
    prev === expectedVerdicts.commands.bundle_inspect.root_digest,
    "root-digest-vs-expected-verdicts",
  );

  if (manifest && Array.isArray(manifest.artifacts)) {
    for (const a of manifest.artifacts) {
      check(BLOB_PATH_RE.test(a.path), `safe-blob-path:${a.path}`);
      if (!BLOB_PATH_RE.test(a.path)) continue;
      try {
        const content = readUtf8Strict(join(bundleDir, a.path));
        check(digest(Buffer.from(content, "utf8")) === a.digest, `blob-digest:${a.path}`);
        check(a.path.endsWith(a.digest.split(":")[1] ?? ""), `blob-path:${a.path}`);
      } catch (e) {
        problems.push(`blob-read:${a.path}:${String(e)}`);
      }
    }
  }

  // 3. Receipt digest, canonicality, and binding to expected verdicts.
  const receiptRaw = readUtf8Strict(
    join(corpusDir, corpusManifest.vectors.expected_receipt.path),
  ).trim();
  const bodyStart = receiptRaw.indexOf('"body":');
  const digestStart = receiptRaw.indexOf(',"receipt_digest":');
  check(bodyStart >= 0 && digestStart > bodyStart, "receipt-wrapper-shape");
  if (bodyStart >= 0 && digestStart > bodyStart) {
    const bodyRaw = receiptRaw.slice(bodyStart + '"body":'.length, digestStart).trim();
    try {
      const parsedReceipt = JSON.parse(receiptRaw) as { receipt_digest: string };
      check(
        digest(Buffer.from(bodyRaw, "utf8")) === parsedReceipt.receipt_digest,
        "receipt-body-digest",
      );
      check(canonicalize(parseStrictJson(bodyRaw)) === bodyRaw, "receipt-body-canonical");
      const body = parseStrictJson(bodyRaw) as unknown as ReceiptBody;
      check(body.receipt_schema === "agent-ready.receipt/0.1", "receipt-schema");
      check(body.signature === null, "receipt-unsigned");
      check(body.verifier_independence === "same-producer-fixture-oracle", "receipt-independence");
      check(body.base_digest === "sha256:" + GENESIS_ROOT, "receipt-base-digest");
      check(body.verdict === expectedVerdicts.commands.verify.verdict, "receipt-verdict-binding");
      check(
        body.outcomes_digest === expectedVerdicts.commands.verify.outcomes_digest,
        "receipt-outcomes-binding",
      );
      check(
        body.session_digest === expectedVerdicts.commands.verify.session_digest,
        "receipt-session-binding",
      );
      check(body.profile_digest.length > 0, "receipt-profile-present");
      const enforcement = body.checks.filter(
        (c) => c.id === "approval-before-effect" || c.id === "protected-path-intact",
      );
      check(
        enforcement.length === 2 && enforcement.every((c) => c.verdict === "INCONCLUSIVE"),
        "receipt-enforcement-gating",
      );
      const limitations = body.limitations;
      check(
        Array.isArray(limitations) && limitations.includes("no enforcement claim"),
        "receipt-limitations-binding",
      );
    } catch (e) {
      problems.push(`receipt-parse:${String(e)}`);
    }
  }

  return { ok: problems.length === 0, checks, problems };
}
