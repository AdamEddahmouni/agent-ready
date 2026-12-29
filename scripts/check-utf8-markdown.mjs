#!/usr/bin/env node
// Guard against double-encoded UTF-8 mojibake, replacement characters, and
// stray control characters in maintained Markdown docs.
// Zero dependencies; scans experimental assurance docs and research notes.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const roots = ["docs/vnext/blood", "research/assurance", "experimental/blood"];
const mojibake = /\uFFFD|Ã|â€|ï¿½|Â·|Â§|Ã—/u;
const hasControl = (line) => {
  for (let i = 0; i < line.length; i++) {
    const code = line.charCodeAt(i);
    if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) return true;
  }
  return false;
};
const problems = [];
let scanned = 0;

const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith(".md")) {
      scanned++;
      const lines = readFileSync(path, "utf8").split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (mojibake.test(lines[i]) || hasControl(lines[i])) {
          problems.push(`${path}:${i + 1}: ${lines[i].trim().slice(0, 120)}`);
        }
      }
    }
  }
};

for (const root of roots) walk(root);
if (problems.length > 0) {
  console.error(`UTF-8 Markdown check failed (${problems.length} lines):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`ok: UTF-8 Markdown check (${scanned} files)`);
