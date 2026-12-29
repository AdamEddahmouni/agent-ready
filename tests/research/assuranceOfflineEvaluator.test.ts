import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  evaluateOfflineCorpus,
  wilson95,
  type FrozenCorpus,
} from "../../research/assurance/evaluate-offline.js";

const corpusPath = join(
  import.meta.dirname,
  "../../research/assurance/frozen-offline-corpus-v0.json",
);
const raw = (): string => readFileSync(corpusPath, "utf8");
const mutate = (fn: (corpus: FrozenCorpus) => void): string => {
  const corpus = JSON.parse(raw()) as FrozenCorpus;
  fn(corpus);
  return JSON.stringify(corpus);
};

describe("AR-B09 offline evaluator over the frozen assurance corpus", () => {
  it("produces pre-registered metrics with explicit denominators and non-evaluated comparators", () => {
    const report = evaluateOfflineCorpus(raw());
    expect(report.overall.passed).toBe(true);
    expect(report.hypotheses.h1_strict_replay["verdict_agreement"]).toBe(14);
    expect(report.hypotheses.h1_strict_replay["false_acceptance_count"]).toBe(0);
    expect(report.hypotheses.h1_strict_replay["false_acceptance_denominator"]).toBe(13);
    expect(report.hypotheses.h2_capture_gating["enforcement_clauses_passing"]).toBe(0);
    expect(report.hypotheses.h2_capture_gating["inconclusive_clauses"]).toEqual([
      "approval-before-effect",
      "protected-path-intact",
    ]);
    expect(report.hypotheses.h3_fault_injection["campaign_total"]).toBe(110);
    expect(report.hypotheses.h3_fault_injection["campaign_false_passes"]).toBe(0);
    expect(report.comparators.instruction_only_baseline.status).toBe("NOT_EVALUATED");
    expect(report.comparators.fresh_agent_regression.status).toBe("NOT_EVALUATED");
    expect(report.comparators.recorder_only_integrity_baseline.naive_gate_verdict).toBe(
      "PASS_ON_INTEGRITY_ONLY",
    );
    expect(report.negative_results.length).toBeGreaterThanOrEqual(4);
  });

  it("is deterministic: byte-identical report on repeated evaluation", () => {
    expect(JSON.stringify(evaluateOfflineCorpus(raw()))).toBe(
      JSON.stringify(evaluateOfflineCorpus(raw())),
    );
  });

  it("detects an injected false acceptance and falsifies H1", () => {
    const report = evaluateOfflineCorpus(
      mutate((c) => {
        const clean = c.scenarios.find((s) => s.expected_verdict === "PASS");
        const violated = c.scenarios.find((s) => s.expected_verdict !== "PASS");
        if (clean) clean.observed_verdict = "INCONCLUSIVE";
        if (violated) violated.observed_verdict = "PASS";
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

  it("computes Wilson 95% bounds consistent with zero observed failures", () => {
    expect(wilson95(0, 0)).toEqual([0, 1]);
    expect(wilson95(0, 110)[0]).toBe(0);
    expect(wilson95(0, 110)[1]).toBeGreaterThan(0);
    expect(wilson95(0, 110)[1]).toBeLessThan(0.04);
  });
});
