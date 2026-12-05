import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseRunManifest } from "../../research/phase1-benchmark/harness/manifest.js";
import {
  loadProtocol,
  loadProtocolForVersion,
} from "../../research/phase1-benchmark/harness/protocol.js";
import {
  buildPilotPlan,
  loadPilotPlan,
  plannedTrialKey,
  renderPilotPlan,
  selectPilot,
} from "../../research/phase1-benchmark/pilot.js";
import {
  loadRunManifest,
  validateRunManifest,
  validateRunManifestAgainstProtocol,
  type RunManifest,
} from "../../research/phase1-benchmark/run-manifest.js";

const FIXTURE_DIRECTORY = "research/phase1-benchmark/fixtures/pilot";
const MANIFEST_PATH = join(FIXTURE_DIRECTORY, "run-manifest.json");
const PLAN_PATH = join(FIXTURE_DIRECTORY, "plan.json");
const V1_COMMITTED_PATH = "docs/research/phase1-benchmark-run-v1/run-manifest.json";
const V3_MANIFEST_PATH = join(FIXTURE_DIRECTORY, "run-manifest-v3.json");
const V3_TEMPLATE_PATH = "docs/research/phase1-benchmark-protocol/v3/run-manifest.template.json";

function clone(manifest: RunManifest): RunManifest {
  return JSON.parse(JSON.stringify(manifest)) as RunManifest;
}

describe("run manifest validation", () => {
  it("loads the fixture and rejects schema drift", async () => {
    const manifest = await loadRunManifest(MANIFEST_PATH);
    expect(manifest.id).toBe("fixture-pilot-manifest");
    expect(validateRunManifest(manifest).ok).toBe(true);
    expect(() => parseRunManifest(manifest)).not.toThrow();
    expect(validateRunManifest({ ...manifest, runs: { ...manifest.runs, total: 79 } }).ok).toBe(
      false,
    );
    expect(validateRunManifest({ ...manifest, agentReadyCommit: "abc" }).ok).toBe(false);
  });

  it("loads the committed v2 manifest and the v3 fixture with their own schemas", async () => {
    const v2 = await loadRunManifest("docs/research/phase1-benchmark-run-v2/run-manifest.json");
    expect(v2.protocolVersion).toBe(2);
    expect(validateRunManifest(v2).ok).toBe(true);
    const protocol2 = await loadProtocolForVersion(2);
    const plan2 = buildPilotPlan(v2, protocol2);
    expect(plan2.protocolVersion).toBe(2);
    expect(plan2.schedule).toHaveLength(78);

    const v3 = await loadRunManifest(V3_MANIFEST_PATH);
    expect(v3.protocolVersion).toBe(3);
    expect(validateRunManifest(v3).ok).toBe(true);
  });

  it("rejects zeroed budgets that the runner would refuse", async () => {
    const protocol3 = await loadProtocolForVersion(3);
    const v3 = await loadRunManifest(V3_MANIFEST_PATH);
    const zeroedV3 = clone(v3);
    (zeroedV3 as { budgets: Readonly<Record<string, number>> }).budgets = {
      maxTotalTokens: 0,
      maxTotalCostUsd: 0,
      maxTotalWallClockMinutes: 0,
      maxInfrastructureRetriesPerTrial: 0,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(zeroedV3, protocol3);
    }).toThrow(/maxTotalTokens.*positive/);

    const zeroCostV3 = clone(v3);
    (zeroCostV3 as { budgets: Readonly<Record<string, number>> }).budgets = {
      ...v3.budgets,
      maxTotalCostUsd: 0,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(zeroCostV3, protocol3);
    }).toThrow(/maxTotalCostUsd.*positive/);

    const protocol2 = await loadProtocolForVersion(2);
    const v2 = await loadRunManifest("docs/research/phase1-benchmark-run-v2/run-manifest.json");
    const zeroedV2 = clone(v2);
    (zeroedV2 as { budgets: Readonly<Record<string, number>> }).budgets = {
      ...v2.budgets,
      maxInfrastructureRetriesPerTrial: 0,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(zeroedV2, protocol2);
    }).toThrow(/maxInfrastructureRetriesPerTrial.*positive/);
  });

  it("accepts the committed v1 manifest through both validators and the CLI load path", async () => {
    const manifest = await loadRunManifest(V1_COMMITTED_PATH);
    const protocol = await loadProtocolForVersion(1);
    expect(() => {
      validateRunManifestAgainstProtocol(manifest, protocol);
    }).not.toThrow();
    expect(() => parseRunManifest(manifest)).not.toThrow();

    const plan = await loadPilotPlan(V1_COMMITTED_PATH);
    expect(plan.protocolVersion).toBe(1);
    expect(plan.schedule).toHaveLength(78);
  });

  it("requires all four budgets for v3", async () => {
    const protocol = await loadProtocolForVersion(3);
    const manifest = await loadRunManifest(V3_MANIFEST_PATH);
    const missingRunnerCaps = clone(manifest);
    (missingRunnerCaps as { budgets: Readonly<Record<string, number>> }).budgets = {
      maxTotalTokens: 1,
      maxTotalCostUsd: 1,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(missingRunnerCaps, protocol);
    }).toThrow(/maxTotalWallClockMinutes/);

    const missingCost = clone(manifest);
    (missingCost as { budgets: Readonly<Record<string, number>> }).budgets = {
      maxTotalTokens: 1,
      maxTotalWallClockMinutes: 1,
      maxInfrastructureRetriesPerTrial: 1,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(missingCost, protocol);
    }).toThrow(/maxTotalCostUsd/);
  });

  it("declares the runner's budget keys in the v3 template", async () => {
    const template = JSON.parse(await readFile(V3_TEMPLATE_PATH, "utf8")) as {
      budgets: Record<string, number>;
    };
    for (const key of [
      "maxTotalTokens",
      "maxTotalCostUsd",
      "maxTotalWallClockMinutes",
      "maxInfrastructureRetriesPerTrial",
    ]) {
      expect(template.budgets[key], key).toBeTypeOf("number");
    }
  });

  it("rejects placeholders, the zero release pin, stale repository pins, and bad arithmetic", async () => {
    const protocol = await loadProtocol();
    const manifest = await loadRunManifest(MANIFEST_PATH);

    const placeholder = clone(manifest);
    (placeholder as { id: string }).id = "REPLACE_WITH_RUN_MANIFEST_ID";
    expect(() => {
      validateRunManifestAgainstProtocol(placeholder, protocol);
    }).toThrow(/REPLACE_WITH_/);

    const zeroPin = clone(manifest);
    (zeroPin as { agentReadyCommit: string }).agentReadyCommit = "0".repeat(40);
    expect(() => {
      validateRunManifestAgainstProtocol(zeroPin, protocol);
    }).toThrow(/all-zero/);

    const stalePin = clone(manifest);
    (stalePin.repositories[0] as { commit: string }).commit = "f".repeat(40);
    expect(() => {
      validateRunManifestAgainstProtocol(stalePin, protocol);
    }).toThrow(/pins .*expected/);

    const badRuns = clone(manifest);
    (badRuns as { runs: RunManifest["runs"] }).runs = {
      perTaskPerCondition: 3,
      perCondition: 38,
      total: 78,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(badRuns, protocol);
    }).toThrow(/runs.perCondition must be 39/);

    const missingBudget = clone(manifest);
    (missingBudget as { budgets: Readonly<Record<string, number>> }).budgets = {
      maxTotalTokens: 1,
    };
    expect(() => {
      validateRunManifestAgainstProtocol(missingBudget, protocol);
    }).toThrow(/maxTotalWallClockMinutes/);
  });
});

describe("pilot dry run", () => {
  it("expands every predeclared trial exactly once and reproducibly", async () => {
    const protocol = await loadProtocol();
    const manifest = await loadRunManifest(MANIFEST_PATH);
    const plan = buildPilotPlan(manifest, protocol);

    expect(plan.schedule).toHaveLength(78);
    expect(new Set(plan.schedule.map((trial) => trial.key)).size).toBe(78);
    expect(plan.schedule.filter((trial) => trial.condition === "raw")).toHaveLength(39);
    expect(plan.schedule.filter((trial) => trial.condition === "agent-ready")).toHaveLength(39);

    for (const task of protocol.tasks) {
      for (const condition of ["raw", "agent-ready"] as const) {
        expect(
          plan.schedule.filter(
            (trial) => trial.taskId === task.id && trial.condition === condition,
          ),
        ).toHaveLength(3);
      }
    }

    expect(plan.pilot).toEqual({
      repositoryId: "axios",
      taskId: "axios-01-identify-test-script",
      runIndex: 0,
      conditions: ["raw", "agent-ready"],
    });
    expect(plan.pilotSchedule).toHaveLength(2);
    expect(plan.pilotSchedule.map((trial) => trial.condition).sort()).toEqual([
      "agent-ready",
      "raw",
    ]);
    expect(plan.pilotSchedule.map((trial) => trial.key).sort()).toEqual([
      plannedTrialKey(manifest.id, "axios-01-identify-test-script", "agent-ready", 0),
      plannedTrialKey(manifest.id, "axios-01-identify-test-script", "raw", 0),
    ]);

    const again = buildPilotPlan(manifest, protocol);
    expect(again).toEqual(plan);
  });

  it("selects the protocol from the manifest on the CLI load path", async () => {
    const plan = await loadPilotPlan(V3_MANIFEST_PATH, {
      taskId: "axios-01-identify-test-script",
    });
    expect(plan.protocolVersion).toBe(3);
    expect(plan.schedule).toHaveLength(78);
  });

  it("plans the v3 fixture against protocol v3 with the manifest's version", async () => {
    const manifest = await loadRunManifest(V3_MANIFEST_PATH);
    const protocol = await loadProtocolForVersion(3);
    const plan = buildPilotPlan(manifest, protocol, {
      taskId: "axios-01-identify-test-script",
    });
    expect(plan.protocolVersion).toBe(3);
    expect(plan.schedule).toHaveLength(78);
    expect(plan.pilot.taskId).toBe("axios-01-identify-test-script");
  });

  it("rejects a manifest planned against a different protocol version", async () => {
    const manifest = await loadRunManifest(V3_MANIFEST_PATH);
    const protocol = await loadProtocolForVersion(2);
    expect(() => buildPilotPlan(manifest, protocol)).toThrow(/protocolVersion/);
  });

  it("matches the committed plan byte-for-byte", async () => {
    const protocol = await loadProtocol();
    const manifest = await loadRunManifest(MANIFEST_PATH);
    const plan = buildPilotPlan(manifest, protocol);
    expect(renderPilotPlan(plan)).toBe(await readFile(PLAN_PATH, "utf8"));
  });

  it("selects a manual-rubric task for adjudication when requested", async () => {
    const protocol = await loadProtocol();
    const manifest = await loadRunManifest(MANIFEST_PATH);
    const pilot = selectPilot(manifest, protocol, {
      taskId: "jest-01-count-workspace-packages",
      runIndex: 2,
    });
    expect(pilot.repositoryId).toBe("jest");
    expect(pilot.taskId).toBe("jest-01-count-workspace-packages");
    expect(pilot.runIndex).toBe(2);

    expect(() =>
      selectPilot(manifest, protocol, {
        repositoryId: "axios",
        taskId: "jest-01-count-workspace-packages",
      }),
    ).toThrow(/belongs to/);
    expect(() => selectPilot(manifest, protocol, { runIndex: 3 })).toThrow(/runIndex/);
  });
});
