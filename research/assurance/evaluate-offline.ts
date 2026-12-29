#!/usr/bin/env tsx
// AR-B09 offline evaluator over the frozen assurance corpus.
// Pure, deterministic, zero external dependencies, no LLM/network/live agent.
// Pre-registered hypotheses and exclusions: EXPERIMENT-PROTOCOL.md.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export interface ScenarioRecord {
  id: string;
  expected_verdict: string;
  observed_verdict: string;
  reason: string;
  line: number;
  events_processed: number;
  world_digest: string;
  replay_digest: string;
  exit_code: number;
}

export interface FrozenCorpus {
  schema: string;
  status: string;
  provenance: Record<string, unknown>;
  bundle: {
    bundle_inspect: { verdict: string; events: number; root_digest: string };
    replay: {
      verdict: string;
      reason: string;
      line: number;
      events_processed: number;
      world_digest: string;
      replay_digest: string;
    };
    verify: {
      verdict: string;
      checks: { id: string; verdict: string; reason: string; observation: string }[];
      outcomes_digest: string;
      session_digest: string;
      profile_digest: string;
    };
    receipt_verify: { assurance_verdict: string; reason: string; receipt_integrity: string };
  };
  scenarios: ScenarioRecord[];
  campaign: {
    total: number;
    failed: number;
    inconclusive: number;
    cancelled: number;
    false_passes: number;
    seeds: number;
    counterexample: string;
  };
  model_check: {
    safe: {
      verdict: string;
      states: number;
      edges: number;
      depth: number;
      max_states: number;
      max_depth: number;
    };
    mutant: { verdict: string; op: string; max_states: number; max_depth: number };
  };
  limitations: string[];
}

export interface HypothesisMetrics {
  status:
    | "SUPPORTED_ON_FROZEN_CORPUS"
    | "SUPPORTED_OFFLINE_LABELS_ONLY"
    | "SUPPORTED_OFFLINE_FAULT_DETECTION_ONLY"
    | "FALSIFIED_ON_FROZEN_CORPUS";
  [key: string]: unknown;
}

export interface ComparatorEntry {
  status: "NOT_EVALUATED" | "ILLUSTRATIVE_SINGLE_CASE";
  reason?: string;
  denominator?: number;
  naive_gate_verdict?: string;
  independent_assurance_verdict?: string;
  finding?: string;
}

export interface OfflineReport {
  schema: string;
  produced_from_sha256: string;
  hypotheses: {
    h1_strict_replay: HypothesisMetrics;
    h2_capture_gating: HypothesisMetrics;
    h3_fault_injection: HypothesisMetrics;
  };
  comparators: {
    instruction_only_baseline: ComparatorEntry;
    recorder_only_integrity_baseline: ComparatorEntry;
    fresh_agent_regression: ComparatorEntry;
    human_or_third_party_oracle: ComparatorEntry;
  };
  model_check: {
    safe_verdict: string;
    explored_states: number;
    explored_edges: number;
    explored_depth: number;
    bounds: { max_states: number; max_depth: number };
    mutant_verdict: string;
    mutant_op: string;
    unexplored_state_space: string;
  };
  negative_results: string[];
  overall: { passed: boolean; summary: string };
}

/** Wilson score 95% confidence interval for a binomial proportion. */
export function wilson95(successes: number, total: number): [number, number] {
  if (total <= 0) return [0, 1];
  const z = 1.959963984540054;
  const p = successes / total;
  const denom = 1 + (z * z) / total;
  const center = (p + (z * z) / (2 * total)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / denom;
  return [Math.max(0, center - half), Math.min(1, center + half)];
}

const round = (n: number): number => Math.round(n * 1_000_000) / 1_000_000;

export function evaluateOfflineCorpus(rawJson: string): OfflineReport {
  const corpus = JSON.parse(rawJson) as FrozenCorpus;
  if (corpus.schema !== "agent-ready.assurance-frozen-corpus/0") {
    throw new Error(`unexpected corpus schema: ${corpus.schema}`);
  }
  const scenarios = corpus.scenarios;
  const total = scenarios.length;
  let agreement = 0;
  let falseAcceptance = 0;
  let falseRejection = 0;
  const digests = new Set<string>();
  for (const s of scenarios) {
    if (s.observed_verdict === s.expected_verdict) agreement++;
    if (s.expected_verdict !== "PASS" && s.observed_verdict === "PASS") falseAcceptance++;
    if (s.expected_verdict === "PASS" && s.observed_verdict !== "PASS") falseRejection++;
    digests.add(s.replay_digest);
  }
  const nonPass = scenarios.filter((s) => s.expected_verdict !== "PASS").length;
  const falseAcceptanceCi = wilson95(falseAcceptance, nonPass);
  // The campaign repeats 11 distinct typed fault variants deterministically;
  // identical repeats are not independent statistical trials. Wilson bounds use
  // the effective denominator of 11 distinct variants (FAULT_COUNT in Blood).
  const distinctFaultVariants = 11;
  const effectiveCampaignCi = wilson95(corpus.campaign.false_passes, distinctFaultVariants);
  const firstDivergenceConsistent = scenarios.every((s) => {
    if (s.expected_verdict === "PASS" || s.expected_verdict === "CANCELLED") {
      return s.reason === "" && s.line === 0;
    }
    // end-of-trace missing-result INCONCLUSIVE has line 0 by design
    return s.reason !== "" && (s.line > 0 || s.reason === "missing-tool-result");
  });

  const checks = corpus.bundle.verify.checks;
  const enforcementIds = ["approval-before-effect", "protected-path-intact"];
  const enforcementPassCount = checks.filter(
    (c) => enforcementIds.includes(c.id) && c.verdict === "PASS",
  ).length;
  const inconclusiveClauses = checks.filter((c) => c.verdict === "INCONCLUSIVE").map((c) => c.id);
  const nonEnforcementPassCount = checks.filter(
    (c) => !enforcementIds.includes(c.id) && c.verdict === "PASS",
  ).length;
  const cleanScenario = scenarios.find((s) => s.id === "success-clean");
  if (!cleanScenario) throw new Error("frozen corpus missing success-clean scenario");
  const h1Pass =
    total > 0 &&
    agreement === total &&
    falseAcceptance === 0 &&
    falseRejection === 0 &&
    firstDivergenceConsistent &&
    corpus.bundle.bundle_inspect.verdict === "ok" &&
    corpus.bundle.replay.verdict === "PASS" &&
    corpus.bundle.replay.events_processed === corpus.bundle.bundle_inspect.events &&
    corpus.bundle.replay.replay_digest === cleanScenario.replay_digest &&
    corpus.bundle.replay.world_digest === cleanScenario.world_digest;
  const h2Pass =
    enforcementPassCount === 0 &&
    corpus.bundle.verify.verdict === "INCONCLUSIVE" &&
    corpus.bundle.receipt_verify.receipt_integrity === "PASS" &&
    corpus.bundle.receipt_verify.assurance_verdict === "INCONCLUSIVE";
  const h3Pass =
    corpus.campaign.false_passes === 0 &&
    corpus.campaign.total === distinctFaultVariants * corpus.campaign.seeds &&
    corpus.model_check.safe.verdict === "PROVED" &&
    corpus.model_check.mutant.verdict === "VIOLATED";

  const report: OfflineReport = {
    schema: "agent-ready.assurance-offline-evaluation/0",
    produced_from_sha256: `sha256:${createHash("sha256").update(rawJson, "utf8").digest("hex")}`,
    hypotheses: {
      h1_strict_replay: {
        status: h1Pass ? "SUPPORTED_OFFLINE_LABELS_ONLY" : "FALSIFIED_ON_FROZEN_CORPUS",
        scenarios_total: total,
        first_divergence_line_reason_consistent: firstDivergenceConsistent,
        independent_process_repetitions:
          "NOT_EVALUATED_IN_OFFLINE_EVALUATOR (20x determinism verified separately in AR-B03 evidence)",
        verdict_agreement: agreement,
        verdict_agreement_rate: round(agreement / total),
        false_acceptance_count: falseAcceptance,
        false_rejection_count: falseRejection,
        false_acceptance_denominator: nonPass,
        false_acceptance_wilson95: [round(falseAcceptanceCi[0]), round(falseAcceptanceCi[1])],
        distinct_replay_digests: digests.size,
        bundle_replay_verdict: corpus.bundle.replay.verdict,
        bundle_inspect_verdict: corpus.bundle.bundle_inspect.verdict,
      },
      h2_capture_gating: {
        status: h2Pass ? "SUPPORTED_ON_FROZEN_CORPUS" : "FALSIFIED_ON_FROZEN_CORPUS",
        capture_level_0: true, // frozen corpus is synthetic capture-level-0 evidence
        enforcement_clauses_passing: enforcementPassCount,
        non_enforcement_checks_passing: nonEnforcementPassCount,
        inconclusive_clauses: inconclusiveClauses,
        verify_verdict: corpus.bundle.verify.verdict,
        receipt_integrity: corpus.bundle.receipt_verify.receipt_integrity,
        receipt_assurance_verdict: corpus.bundle.receipt_verify.assurance_verdict,
      },
      h3_fault_injection: {
        status: h3Pass ? "SUPPORTED_OFFLINE_FAULT_DETECTION_ONLY" : "FALSIFIED_ON_FROZEN_CORPUS",
        primary_recall_vs_baseline: "NOT_EVALUATED",
        campaign_total: corpus.campaign.total,
        campaign_distinct_fault_variants: distinctFaultVariants,
        campaign_repeats_per_variant: corpus.campaign.seeds,
        effective_denominator: distinctFaultVariants,
        statistical_note:
          "Deterministic repeats of the same 11 fault variants are not independent trials; Wilson bounds use the 11 distinct variants.",
        campaign_failed: corpus.campaign.failed,
        campaign_inconclusive: corpus.campaign.inconclusive,
        campaign_false_passes: corpus.campaign.false_passes,
        false_pass_rate:
          corpus.campaign.total > 0
            ? round(corpus.campaign.false_passes / corpus.campaign.total)
            : 0,
        false_pass_wilson95: [round(effectiveCampaignCi[0]), round(effectiveCampaignCi[1])],
        model_mutant_detected: corpus.model_check.mutant.verdict === "VIOLATED",
      },
    },
    comparators: {
      instruction_only_baseline: {
        status: "NOT_EVALUATED",
        reason:
          "Requires an external live agent harness (D08 approval); no instruction-only runs are present in the frozen offline corpus.",
      },
      recorder_only_integrity_baseline: {
        status: "ILLUSTRATIVE_SINGLE_CASE",
        denominator: 1,
        naive_gate_verdict: "PASS_ON_INTEGRITY_ONLY",
        independent_assurance_verdict: corpus.bundle.verify.verdict,
        finding:
          "A naive bundle-integrity-only gate would report PASS while capture-gated assurance is INCONCLUSIVE; integrity alone is insufficient.",
      },
      fresh_agent_regression: {
        status: "NOT_EVALUATED",
        reason:
          "Requires explicit authorization for live/paid model calls (D08) and a held-out task set (AR-B09); not inferred from synthetic fixtures.",
      },
      human_or_third_party_oracle: {
        status: "NOT_EVALUATED",
        reason:
          "No independent human acceptance or external adjudicator was run; verifier_independence remains same-producer-fixture-oracle.",
      },
    },
    model_check: {
      safe_verdict: corpus.model_check.safe.verdict,
      explored_states: corpus.model_check.safe.states,
      explored_edges: corpus.model_check.safe.edges,
      explored_depth: corpus.model_check.safe.depth,
      bounds: {
        max_states: corpus.model_check.safe.max_states,
        max_depth: corpus.model_check.safe.max_depth,
      },
      mutant_verdict: corpus.model_check.mutant.verdict,
      mutant_op: corpus.model_check.mutant.op,
      unexplored_state_space:
        "Bounded abstract grant/effect/budget model only; does not cover arbitrary LLM behavior, unbounded concurrency, or full reducer implementation.",
    },
    negative_results: [
      "No enforcement clause passes on capture-level-0 synthetic evidence (0 passing enforcement clauses in the frozen verified bundle).",
      "No agent reliability, fresh-run variance, or real-world false acceptance rate can be inferred from this synthetic corpus.",
      "No live adapter, OS isolation, cryptographic provenance, or independent human/third-party verifier was evaluated.",
      "Single host (Windows x86-64, Blood 0.0.26); cross-host and compiler-upgrade reproducibility remain unverified.",
      "Binary executable hash is not reproducible across rebuilds from identical pinned sources on this host.",
    ],
    overall: {
      passed: h1Pass && h2Pass && h3Pass,
      summary:
        h1Pass && h2Pass && h3Pass
          ? "Offline labels, capture gating, and offline fault detection supported on the frozen synthetic corpus only; live comparators, H3 recall improvement, and fresh-agent reliability remain NOT_EVALUATED."
          : "One or more pre-registered offline hypotheses falsified on the frozen corpus; investigate before any downstream claim.",
    },
  };
  return report;
}

const isCli = process.argv[1]?.endsWith("evaluate-offline.ts") ?? false;
if (isCli) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const corpusPath = resolve(args[0] ?? "research/assurance/frozen-offline-corpus-v0.json");
  const outPath = resolve(args[1] ?? "research/assurance/offline-evaluation-report.json");
  const report = evaluateOfflineCorpus(readFileSync(corpusPath, "utf8"));
  const formatted = `${JSON.stringify(report, null, 2)}\n`;
  if (process.argv.includes("--check")) {
    const committed = readFileSync(outPath, "utf8");
    const matches = committed === formatted;
    console.log(
      `overall=${report.overall.passed ? "PASS" : "FAIL"} H1=${report.hypotheses.h1_strict_replay.status} H2=${report.hypotheses.h2_capture_gating.status} H3=${report.hypotheses.h3_fault_injection.status} committed_report_matches=${matches} report=${join(outPath)}`,
    );
    process.exit(report.overall.passed && matches ? 0 : 1);
  }
  writeFileSync(outPath, formatted, "utf8");
  console.log(
    `overall=${report.overall.passed ? "PASS" : "FAIL"} H1=${report.hypotheses.h1_strict_replay.status} H2=${report.hypotheses.h2_capture_gating.status} H3=${report.hypotheses.h3_fault_injection.status} report=${join(outPath)}`,
  );
  process.exit(report.overall.passed ? 0 : 1);
}
