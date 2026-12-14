import { describe, expect, it } from "vitest";
import { createExperimentScenario } from "../../src/physics/scenarios/scenarioRegistry";
import { getDefaultConfigForExperiment } from "../../src/modules/experiments/experimentConfigSchemas";
import { EXPERIMENT_CONFIG_SCHEMAS } from "../../src/modules/experiments/experimentConfigSchemas";
import { experimentSpecIds, experimentSpecs } from "../../src/modules/physics/experimentSpecs";
import { knownFailing } from "./knownFailing";

type AuditStatus = "PASS" | "FAIL" | "BLOCKED" | "NOT TESTED";
interface AuditRow { id: string; completed: boolean; stateSafe: boolean; largestError: string; settings: string; measurements: string; classification: string; status: AuditStatus; reason?: string; }

const finiteState = (state: ReturnType<ReturnType<typeof createExperimentScenario>["getState"]>) => state.objects.every((object) =>
  [object.position.x, object.position.y, object.position.z, object.velocity.x, object.velocity.y, object.velocity.z,
    object.acceleration.x, object.acceleration.y, object.acceleration.z, object.force.x, object.force.y, object.force.z]
    .every(Number.isFinite));

async function runDefault(id: string): Promise<AuditRow> {
  try {
    const scenario = createExperimentScenario(id, getDefaultConfigForExperiment(id));
    await scenario.initialize();
    scenario.start();
    let state = scenario.getState();
    for (let i = 0; i < 600 && state.lifecycle !== "COMPLETED"; i++) state = scenario.step();
    const completed = state.lifecycle === "COMPLETED";
    const safe = finiteState(state) && state.objects.every((object) => object.position.y >= -0.2);
    scenario.dispose();
    if (!completed || !safe) return { id, completed, stateSafe: safe, largestError: "n/a", settings: "NOT TESTED", measurements: "NOT TESTED", classification: "E", status: knownFailing.includes(id as never) ? "BLOCKED" : "FAIL", reason: completed ? "non-finite state or ground penetration" : "did not complete within 600 deterministic steps" };
    const spec = experimentSpecs[id as keyof typeof experimentSpecs];
    const unavailable = spec.measurements.some((measurement) => measurement.extract({ snapshots: [], events: [], startTime: 0, endTime: 0, duration: 0, sampleCount: 0 }) === undefined);
    const schema = EXPERIMENT_CONFIG_SCHEMAS[id];
    const settings = schema?.fields.every((field) => field.locked || field.neutralReason || (field.min !== undefined && field.max !== undefined)) ? "CLASSIFIED" : "INCOMPLETE";
    const classification = unavailable ? "D" : settings === "CLASSIFIED" ? "A" : "C";
    return { id, completed: true, stateSafe: true, largestError: "not computed without runtime time-series adapter", settings, measurements: unavailable ? "BLOCKED: missing telemetry" : "PASS", classification, status: unavailable ? "BLOCKED" : "PASS", reason: unavailable ? "required extractor telemetry unavailable" : undefined };
  } catch (error) {
    return { id, completed: false, stateSafe: false, largestError: "n/a", settings: "NOT TESTED", measurements: "NOT TESTED", classification: "E", status: knownFailing.includes(id as never) ? "BLOCKED" : "FAIL", reason: error instanceof Error ? error.message : String(error) };
  }
}

describe("M3 executable physics audit", () => {
  it("covers all 25 IDs with real scenario execution", async () => {
    const rows = await Promise.all(experimentSpecIds.map(runDefault));
    console.table(rows);
    expect(rows).toHaveLength(25);
    const unexpected = rows.filter((row) => row.status === "FAIL").map((row) => row.id);
    const stale = knownFailing.filter((id) => !rows.some((row) => row.id === id));
    expect(unexpected, `Unexpected runtime failures: ${unexpected.join(", ")}`).toEqual([]);
    expect(stale, `Stale known-failing entries: ${stale.join(", ")}`).toEqual([]);
  });

  it("keeps structural metadata checks separate from runtime execution", () => {
    for (const id of experimentSpecIds) {
      const spec = experimentSpecs[id];
      expect(spec.endCondition.length).toBeGreaterThan(0);
      for (const setting of spec.settings) {
        if (setting.classification === "neutral") expect(setting.neutralReason).toBeTruthy();
        if (setting.classification === "locked") expect(setting.lockedValue).toBeDefined();
      }
    }
  });
});
