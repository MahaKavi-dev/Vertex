import { describe, expect, it } from "vitest";
import { EXPERIMENT_CONFIG_SCHEMAS, getDefaultConfigForExperiment } from "../../experiments/experimentConfigSchemas";
import { EXPERIMENT_REGISTRY } from "../../experiments/experimentRegistry";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";
import { validateGenericExperimentConfig } from "../validation/genericValidator";
import { experimentScenarioRegistry } from "../../../physics/scenarios/scenarioRegistry";

const ids = ["uniform_circular_motion", "rotational_motion", "torque_and_balance", "lever_experiment"] as const;
const value = (id: string, config: Record<string, unknown>, measurementId: string): number => {
  const measurement = calculateAnalyticalResults(id, config).find(({ id: resultId }) => resultId === measurementId);
  expect(measurement, `${id}.${measurementId}`).toBeDefined();
  return measurement!.value;
};

describe("Batch 2 schemas and analytical formulas", () => {
  it("validates finite defaults and rejects non-finite or out-of-range values", () => {
    for (const id of ids) {
      const schema = EXPERIMENT_CONFIG_SCHEMAS[id];
      const defaults = getDefaultConfigForExperiment(id);
      expect(validateGenericExperimentConfig(id, defaults)).toEqual({ valid: true, errors: [] });
      for (const field of schema.fields) {
        expect(defaults[field.name]).toBe(field.default);
        if (field.type !== "number") continue;
        expect(validateGenericExperimentConfig(id, { ...defaults, [field.name]: Number.NaN }).valid).toBe(false);
        if (field.min !== undefined) {
          expect(validateGenericExperimentConfig(id, { ...defaults, [field.name]: field.min - 0.001 }).valid).toBe(false);
        }
        if (field.max !== undefined) {
          expect(validateGenericExperimentConfig(id, { ...defaults, [field.name]: field.max + 0.001 }).valid).toBe(false);
        }
      }
    }
  });

  it("calculates centripetal acceleration, force, period, and angular speed", () => {
    const config = { mass: 3, radius: 4, speed: 8 };
    expect(value("uniform_circular_motion", config, "centripetal_acceleration")).toBeCloseTo(16, 12);
    expect(value("uniform_circular_motion", config, "centripetal_force")).toBeCloseTo(48, 12);
    expect(value("uniform_circular_motion", config, "period")).toBeCloseTo(Math.PI, 12);
    expect(value("uniform_circular_motion", config, "angular_velocity")).toBeCloseTo(2, 12);
    expect(value("uniform_circular_motion", { ...config, speed: 0 }, "centripetal_acceleration")).toBe(0);
  });

  it("uses constant angular acceleration from torque and applies omega0=0", () => {
    const config = { inertia: 4, torque: 20, duration: 5 };
    expect(value("rotational_motion", config, "angular_acceleration")).toBeCloseTo(5, 12);
    expect(value("rotational_motion", config, "final_angular_velocity")).toBeCloseTo(25, 12);
    expect(value("rotational_motion", config, "angular_displacement")).toBeCloseTo(62.5, 12);
    expect(value("rotational_motion", { ...config, torque: 0 }, "final_angular_velocity")).toBe(0);
  });

  it("calculates signed torques and zero torque at balance", () => {
    const config = { mass1: 4, distance1: 3, mass2: 6, distance2: 2 };
    expect(value("torque_and_balance", config, "torque_left")).toBeCloseTo(117.72, 10);
    expect(value("torque_and_balance", config, "torque_right")).toBeCloseTo(117.72, 10);
    expect(value("torque_and_balance", config, "net_torque")).toBeCloseTo(0, 12);
    expect(value("torque_and_balance", { ...config, distance1: 2 }, "net_torque")).toBeCloseTo(-39.24, 10);
  });

  it("calculates lever mechanical advantage and effort from torque balance", () => {
    const config = { effortArm: 4, loadArm: 1, loadForce: 200 };
    expect(value("lever_experiment", config, "mechanical_advantage")).toBeCloseTo(4, 12);
    expect(value("lever_experiment", config, "effort_force")).toBeCloseTo(50, 12);
    expect(value("lever_experiment", { ...config, loadForce: 0 }, "effort_force")).toBe(0);
  });

  it("keeps all four entries disconnected until M2 scenarios exist", () => {
    for (const id of ids) {
      expect(experimentScenarioRegistry.has(id)).toBe(false);
      expect(EXPERIMENT_REGISTRY.find((entry) => entry.id === id)).toMatchObject({
        status: "ui_ready",
        available: false,
      });
    }
  });
});
