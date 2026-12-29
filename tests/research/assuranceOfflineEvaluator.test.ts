import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import {
  evaluateOfflineCorpus,
  wilson95,
  type FrozenCorpus,
} from "../../research/assurance/evaluate-offline.js";

const corpusPath = join(
  import.meta.dirname,
  "../../research/assurance/frozen-offline-corpus-v0.json",
);
const reportPath = join(
  import.meta.dirname,
  "../../research/assurance/offline-evaluation-report.json",
);
const raw = (): string => readFileSync(corpusPath, "utf8");
const mutate = (fn: (corpus: FrozenCorpus) => void): string => {
  const corpus = JSON.parse(raw()) as FrozenCorpus;
  fn(corpus);
  return JSON.stringify(corpus);
};

describe("AR-B09 offline evaluator over the frozen assurance corpus", () => {
  it("produces pre-registered metrics with honest status, denominators and non-evaluated comparators", () => {
    const report = evaluateOfflineCorpus(raw());
    expect(report.overall.passed).toBe(true);
    expect(report.produced_from_sha256).toBe(
      `sha256:${createHash("sha256").update(raw(), "utf8").digest("hex")}`,
    );
    expect(report.hypotheses.h1_strict_replay.status).toBe("SUPPORTED_OFFLINE_LABELS_ONLY");
    expect(report.hypotheses.h1_strict_replay["verdict_agreement"]).toBe(14);
    expect(report.hypotheses.h1_strict_replay["first_divergence_line_reason_consistent"]).toBe(
      true,
    );
    expect(report.hypotheses.h1_strict_replay["false_acceptance_count"]).toBe(0);
    expect(report.hypotheses.h1_strict_replay["false_acceptance_denominator"]).toBe(13);
    expect(report.hypotheses.h2_capture_gating.status).toBe("SUPPORTED_ON_FROZEN_CORPUS");
    expect(report.hypotheses.h2_capture_gating["enforcement_clauses_passing"]).toBe(0);
    expect(report.hypotheses.h2_capture_gating["inconclusive_clauses"]).toEqual([
      "approval-before-effect",
      "protected-path-intact",
    ]);
    expect(report.hypotheses.h3_fault_injection.status).toBe(
      "SUPPORTED_OFFLINE_FAULT_DETECTION_ONLY",
    );
    expect(report.hypotheses.h3_fault_injection["primary_recall_vs_baseline"]).toBe(
      "NOT_EVALUATED",
    );
    expect(report.hypotheses.h3_fault_injection["effective_denominator"]).toBe(11);
    expect(report.hypotheses.h3_fault_injection["false_pass_wilson95"]).toEqual([0, 0.258833]);
    expect(report.comparators.instruction_only_baseline.status).toBe("NOT_EVALUATED");
    expect(report.comparators.fresh_agent_regression.status).toBe("NOT_EVALUATED");
    expect(report.comparators.recorder_only_integrity_baseline.naive_gate_verdict).toBe(
      "PASS_ON_INTEGRITY_ONLY",
    );
    expect(report.negative_results.length).toBeGreaterThanOrEqual(4);
  });

  it("matches the committed report byte-for-byte (--check contract)", () => {
    expect(readFileSync(reportPath, "utf8")).toBe(
      `${JSON.stringify(evaluateOfflineCorpus(raw()), null, 2)}\n`,
    );
  });

  it("is deterministic: byte-identical report on repeated evaluation", () => {
    expect(JSON.stringify(evaluateOfflineCorpus(raw()))).toBe(
      JSON.stringify(evaluateOfflineCorpus(raw())),
    );
  });

  it("detects an injected false acceptance, false rejection and bundle_inspect mutation", () => {
    const report = evaluateOfflineCorpus(
      mutate((c) => {
        const clean = c.scenarios.find((s) => s.expected_verdict === "PASS");
        const violated = c.scenarios.find((s) => s.expected_verdict !== "PASS");
        if (clean) clean.observed_verdict = "INCONCLUSIVE";
        if (violated) violated.observed_verdict = "PASS";
        c.bundle.bundle_inspect.verdict = "invalid";
      }),
    );
    expect(report.overall.passed).toBe(false);
    expect(report.hypotheses.h1_strict_replay.status).toBe("FALSIFIED_ON_FROZEN_CORPUS");
    expect(report.hypotheses.h1_strict_replay["false_acceptance_count"]).toBe(1);
    expect(report.hypotheses.h1_strict_replay["false_rejection_count"]).toBe(1);
  });

  it("detects an injected level-0 enforcement PASS and falsifies H2", () => {
    const report = evaluateOfflineCorpus(
      mutate((c) => {
        const clause = c.bundle.verify.checks.find((x) => x.id === "approval-before-effect");
        if (clause) clause.verdict = "PASS";
      }),
    );
    expect(report.overall.passed).toBe(false);
    expect(report.hypotheses.h2_capture_gating.status).toBe("FALSIFIED_ON_FROZEN_CORPUS");
    expect(report.hypotheses.h2_capture_gating["enforcement_clauses_passing"]).toBe(1);
  });

  it("falsifies H3 on false passes, broken model proof, or missing mutant detection", () => {
    expect(
      evaluateOfflineCorpus(
        mutate((c) => {
          c.campaign.false_passes = 1;
        }),
      ).hypotheses.h3_fault_injection.status,
    ).toBe("FALSIFIED_ON_FROZEN_CORPUS");
    expect(
      evaluateOfflineCorpus(
        mutate((c) => {
          c.model_check.safe.verdict = "BOUNDED";
        }),
      ).overall.passed,
    ).toBe(false);
    expect(
      evaluateOfflineCorpus(
        mutate((c) => {
          c.model_check.mutant.verdict = "PROVED";
        }),
      ).overall.passed,
    ).toBe(false);
    const empty = evaluateOfflineCorpus(
      mutate((c) => {
        c.campaign.total = 0;
      }),
    );
    expect(empty.overall.passed).toBe(false);
    expect(empty.hypotheses.h3_fault_injection["false_pass_rate"]).toBe(0);
  });

  it("fails --check on a missing or stale committed report and passes on exact match", () => {
    const dir = mkdtempSync(join(tmpdir(), "ar-eval-check-"));
    const corpus = join(dir, "corpus.json");
    const out = join(dir, "report.json");
    const root = join(import.meta.dirname, "../..");
    const script = join(root, "research/assurance/evaluate-offline.ts");
    const tsxCli = join(root, "node_modules/tsx/dist/cli.mjs");
    writeFileSync(corpus, raw());
    const run = (): number =>
      spawnSync(process.execPath, [tsxCli, script, "--check", corpus, out], {
        cwd: root,
        encoding: "utf8",
      }).status ?? -1;
    expect(run()).toBe(1); // missing report
    writeFileSync(out, `${JSON.stringify(evaluateOfflineCorpus(raw()), null, 2)}\n`);
    expect(run()).toBe(0);
    writeFileSync(out, "stale\n");
    expect(run()).toBe(1);
  });

  it("computes exact Wilson 95% bounds with the effective distinct-variant denominator", () => {
    expect(wilson95(0, 0)).toEqual([0, 1]);
    expect(wilson95(0, 11)[0]).toBe(0);
    expect(round6(wilson95(0, 11)[1])).toBe(0.258833);
  });
});

const round6 = (n: number): number => Math.round(n * 1_000_000) / 1_000_000;
