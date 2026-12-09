import { describe, expect, it } from "vitest";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";
import { EXPERIMENT_REGISTRY } from "../../experiments/experimentRegistry";
import { experimentScenarioRegistry } from "../../../physics/scenarios/scenarioRegistry";

const value = (id: string, config: Record<string, unknown>, measurement: string) => {
  const result = calculateAnalyticalResults(id, config).find(({ id: resultId }) => resultId === measurement);
  expect(result).toBeDefined();
  return result!.value;
};

describe("Batch 3 analytical formulas and M2 connections", () => {
  it("calculates spring-mass and pendulum periods", () => {
    expect(value("spring_mass_oscillator", { mass: 2, springConstant: 8, amplitude: 0.5, damping: 0 }, "period")).toBeCloseTo(Math.PI, 12);
    expect(value("simple_pendulum", { length: 1, mass: 1, initialAngle: 10, gravity: 9.81 }, "period")).toBeCloseTo(2 * Math.PI / Math.sqrt(9.81), 12);
  });

  it("calculates underdamped frequency values", () => {
    const config = { mass: 1, springConstant: 80, dampingCoefficient: 1.5, initialDisplacement: 1 };
    const gamma = 0.75;
    expect(value("damped_oscillation", config, "damping_ratio")).toBeCloseTo(gamma, 12);
    expect(value("damped_oscillation", config, "damped_frequency")).toBeCloseTo(Math.sqrt(80 - gamma ** 2), 12);
  });

  it("uses the task-pack wave relation v = fλ", () => {
    expect(value("wave_motion", { frequency: 2, amplitude: 0.5, wavelength: 4 }, "wave_speed")).toBe(8);
  });

  it("recognizes the M2-registered Batch 3 scenario IDs", () => {
    for (const id of ["spring_mass_oscillator", "simple_pendulum", "damped_oscillation", "wave_motion"]) {
      expect(experimentScenarioRegistry.has(id)).toBe(true);
      expect(EXPERIMENT_REGISTRY.find((entry) => entry.id === id)).toMatchObject({ status: "connected", available: true });
    }
    for (const id of ["torque_and_balance", "lever_experiment"]) {
      expect(experimentScenarioRegistry.has(id)).toBe(true);
      expect(EXPERIMENT_REGISTRY.find((entry) => entry.id === id)).toMatchObject({ status: "connected", available: true });
    }
  });
});
