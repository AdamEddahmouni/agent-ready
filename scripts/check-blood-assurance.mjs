#!/usr/bin/env node
// Independent Node.js check of the Blood-native offline core boundary and the
// language-independent assurance compatibility corpus (ADR-0043/0054/0055/0057).
// Zero dependencies, no network, no Blood compiler required.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};
const sha256 = (text) => createHash("sha256").update(text, "utf8").digest("hex");
const read = (p) => readFileSync(p, "utf8");
const walk = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
};

// 1. Compile-time capability boundary (ADR-0043 / ADR-0057).
const manifest = read(join(root, "experimental/blood/package.blood"));
check(
  manifest.includes("caps: [.Stdio, .Env, .Fs]"),
  "package.blood must grant only [.Stdio, .Env, .Fs]",
);
check(manifest.includes('toolchain: "0.0.26"'), "package.blood must pin toolchain 0.0.26");
const lock = read(join(root, "experimental/blood/package.lock"));
check(
  (lock.match(/LockedDep \{/g) ?? []).length === 1,
  "package.lock must contain exactly one locked dependency",
);
check(lock.includes('name: "verify"'), "package.lock dependency must be verify");
check(
  lock.includes('commit: "5e39bf1df33b6f948a10ad29dc8060682bf0233d"'),
  "package.lock must pin verify commit",
);
check(lock.includes('ref: "refs/tags/v0.0.26"'), "package.lock must pin verify tag");

const forbidden = [
  "std.sys.Net",
  "std.os.Libc",
  "std.Unsafe",
  "allow_ffi",
  "http://",
  "https://",
  "BLOOD_HTTP",
];
const sources = walk(join(root, "experimental/blood/src")).filter((p) => p.endsWith(".blood"));
check(sources.length > 0, "no Blood sources found");
for (const file of sources) {
  const text = read(file);
  for (const token of forbidden) {
    check(!text.includes(token), `${relative(root, file)} contains forbidden token ${token}`);
  }
}

// 2. Independent canonical encoding oracle (sorted UTF-8 keys, integer-only).
const canonical = (value) => {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new Error("non-integer number");
    return String(value);
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const keys = Object.keys(value).sort((a, b) =>
    Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8")),
  );
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
};

const corpus = join(root, "compatibility/assurance/v0");
const vector = read(join(corpus, "canonical-vector.ndjson")).trim();
const expectedCanonical = JSON.parse(read(join(corpus, "expected-canonical.json")));
const canonicalBytes = canonical(JSON.parse(vector));
check(
  canonicalBytes === expectedCanonical.canonical,
  "canonical vector bytes differ from independent oracle",
);
check(
  `sha256:${sha256(canonicalBytes)}` === expectedCanonical.digest,
  "canonical vector digest mismatch",
);

// 3. Sealed bundle chain, manifest, blobs, and receipt.
const bundle = join(corpus, "demo-bundle");
const bManifest = JSON.parse(read(join(bundle, "manifest.json")));
const segments = read(join(bundle, "events/000001.ndjson"))
  .split("\n")
  .filter((l) => l.length > 0);
check(
  segments.length === bManifest.event_count,
  `segment line count ${segments.length} != manifest ${bManifest.event_count}`,
);
let prev = "0".repeat(64);
let sawDuplicate = false;
const ids = new Set();
for (let i = 0; i < segments.length; i++) {
  const parts = segments[i].split(" ");
  check(parts.length === 3, `line ${i + 1}: expected 3 fields`);
  const [eventDigest, chainDigest, eventJson] = parts;
  check(`sha256:${sha256(eventJson)}` === eventDigest, `line ${i + 1}: event digest mismatch`);
  check(
    `sha256:${sha256(`${prev}:${eventDigest}`)}` === chainDigest,
    `line ${i + 1}: chain mismatch`,
  );
  const event = JSON.parse(eventJson);
  check(event.sequence === i + 1, `line ${i + 1}: sequence mismatch`);
  if (ids.has(event.event_id)) sawDuplicate = true;
  ids.add(event.event_id);
  prev = chainDigest;
}
check(!sawDuplicate, "duplicate event_id in corpus");
check(prev === bManifest.root_digest, "final chain does not match manifest root_digest");

for (const artifact of bManifest.artifacts) {
  const blobPath = join(bundle, artifact.path);
  let content;
  try {
    content = read(blobPath);
  } catch {
    problems.push(`missing artifact blob ${artifact.path}`);
    continue;
  }
  const digest = `sha256:${sha256(content)}`;
  check(digest === artifact.digest, `blob digest mismatch ${artifact.path}`);
  check(
    blobPath.endsWith(artifact.digest.split(":")[1]),
    `blob path does not match digest ${artifact.path}`,
  );
}

const receiptText = read(join(corpus, "expected-receipt.json")).trim();
const receipt = JSON.parse(receiptText);
const bodyStart = receiptText.indexOf('"body":');
check(bodyStart >= 0, "receipt missing body");
const digestStart = receiptText.indexOf(',"receipt_digest":');
const bodyRaw = receiptText.slice(bodyStart + '"body":'.length, digestStart).trim();
check(`sha256:${sha256(bodyRaw)}` === receipt.receipt_digest, "receipt body digest mismatch");
check(
  receipt.body.verdict === "INCONCLUSIVE",
  "expected receipt verdict must be INCONCLUSIVE (capture gating)",
);
const expectedVerdicts = JSON.parse(read(join(corpus, "expected-verdicts.json")));
check(
  receipt.body.outcomes_digest === expectedVerdicts.commands.verify.outcomes_digest,
  "receipt outcomes digest drift",
);

const canary = "SYNTHETIC_SECRET_CANARY_DO_NOT_PERSIST";
for (const file of walk(bundle)) {
  check(!read(file).includes(canary), `secret canary leaked into ${relative(root, file)}`);
}

if (problems.length > 0) {
  console.error(`blood assurance check failed (${problems.length}):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `ok: offline boundary (capabilities, pinned deps, ${sources.length} sources) and assurance corpus v0 (${segments.length} events, ${bManifest.artifacts.length} blobs, canonical + receipt digests)`,
);
