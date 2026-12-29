#!/usr/bin/env tsx
// Independent TypeScript conformance check against compatibility/assurance/v0.
import { resolve } from "node:path";
import { verifyCorpus } from "./assurance/tsShim.js";

const corpusDir = resolve(process.argv[2] ?? "compatibility/assurance/v0");
const result = verifyCorpus(corpusDir);
if (result.ok) {
  console.log(
    `ok: TypeScript conformance shim verified ${result.checks.length} checks against ${corpusDir}`,
  );
  process.exit(0);
}
console.error(`TypeScript conformance shim failed (${result.problems.length}):`);
for (const p of result.problems) console.error(`  - ${p}`);
process.exit(1);
