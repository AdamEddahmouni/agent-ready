// Independent TypeScript conformance shim for the Agent-Ready assurance corpus v0.
// Does not import Blood internals; implements the canonical codec, hash-linked
// segment chain, CAS blobs, and receipt integrity from the published specs.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface JsonObject {
  [key: string]: JsonValue;
}

export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;

export const GENESIS_ROOT = "0".repeat(64);
export const sha256Hex = (text: string): string =>
  createHash("sha256").update(text, "utf8").digest("hex");
export const digest = (text: string): string => `sha256:${sha256Hex(text)}`;

/** Minimal strict JSON parser: integers only, no duplicate keys, no exponent/float. */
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
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("bad-unicode-escape");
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
    if (raw[i] === "-") i++;
    if (raw[i] === "0") {
      i++;
      if (/[0-9]/.test(raw[i] ?? "")) fail("leading-zero");
    } else if (/[1-9]/.test(raw[i] ?? "")) {
      while (/[0-9]/.test(raw[i] ?? "")) i++;
    } else fail("expected-integer");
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
    if (c === "-" || /[0-9]/.test(c)) return num();
    return fail("unexpected-token");
  };
  const parsed = value();
  ws();
  if (i !== raw.length) fail("trailing-data");
  return parsed;
}

/** Canonical UTF-8 JSON: sorted keys by UTF-8 bytes, minimal escaping, integers only. */
export function canonicalize(value: JsonValue): string {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new Error("non-integer-number");
    return String(value);
  }
  if (typeof value === "string") return JSON.stringify(value);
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

interface BundleManifest {
  event_count: number;
  root_digest: string;
  artifacts: { digest: string; path: string }[];
}

interface SegmentEvent {
  sequence: number;
  event_id: string;
}

export function verifyCorpus(corpusDir: string): ConformanceResult {
  const checks: string[] = [];
  const problems: string[] = [];
  const check = (cond: boolean, message: string): void => {
    if (cond) checks.push(message);
    else problems.push(message);
  };

  // 1. Canonical vector from strict parse.
  const vectorRaw = readFileSync(join(corpusDir, "canonical-vector.ndjson"), "utf8").trim();
  const expectedCanonical = JSON.parse(
    readFileSync(join(corpusDir, "expected-canonical.json"), "utf8"),
  ) as { canonical: string; digest: string };
  try {
    const canonical = canonicalize(parseStrictJson(vectorRaw));
    check(canonical === expectedCanonical.canonical, "canonical-vector-bytes");
    check(digest(canonical) === expectedCanonical.digest, "canonical-vector-digest");
  } catch (e) {
    problems.push(`canonical-vector-error:${String(e)}`);
  }

  // 2. Sealed bundle chain, sequence, manifest root, CAS blobs.
  const bundleDir = join(corpusDir, "demo-bundle");
  const manifest = parseStrictJson(
    readFileSync(join(bundleDir, "manifest.json"), "utf8"),
  ) as unknown as BundleManifest;
  const segment = readFileSync(join(bundleDir, "events/000001.ndjson"), "utf8");
  const lines = segment.split("\n").filter((l) => l.length > 0);
  check(lines.length === manifest.event_count, "event-count");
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
    if (digest(evRaw) !== evDigest) {
      chainOk = false;
      problems.push(`line-${i + 1}-event-digest`);
    }
    if (digest(`${prev}:${evDigest}`) !== chainDigest) {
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
  check(prev === manifest.root_digest, "manifest-root-digest");

  for (const a of manifest.artifacts) {
    const blobPath = join(bundleDir, a.path);
    try {
      const content = readFileSync(blobPath, "utf8");
      check(digest(content) === a.digest, `blob-digest:${a.path}`);
      check(a.path.endsWith(a.digest.split(":")[1] ?? ""), `blob-path:${a.path}`);
    } catch {
      problems.push(`missing-blob:${a.path}`);
    }
  }

  // 3. Receipt body digest and canonical encoding.
  const receiptRaw = readFileSync(join(corpusDir, "expected-receipt.json"), "utf8").trim();
  const bodyStart = receiptRaw.indexOf('"body":');
  const digestStart = receiptRaw.indexOf(',"receipt_digest":');
  check(bodyStart >= 0 && digestStart > bodyStart, "receipt-wrapper-shape");
  if (bodyStart >= 0 && digestStart > bodyStart) {
    const bodyRaw = receiptRaw.slice(bodyStart + '"body":'.length, digestStart).trim();
    try {
      check(
        digest(bodyRaw) === (JSON.parse(receiptRaw) as { receipt_digest: string }).receipt_digest,
        "receipt-body-digest",
      );
      check(canonicalize(parseStrictJson(bodyRaw)) === bodyRaw, "receipt-body-canonical");
    } catch (e) {
      problems.push(`receipt-parse:${String(e)}`);
    }
  }

  return { ok: problems.length === 0, checks, problems };
}
