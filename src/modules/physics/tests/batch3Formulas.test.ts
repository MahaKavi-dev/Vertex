import { describe, expect, it } from "vitest";
import { EXPERIMENT_CONFIG_SCHEMAS, getDefaultConfigForExperiment } from "../../experiments/experimentConfigSchemas";
import { EXPERIMENT_REGISTRY } from "../../experiments/experimentRegistry";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";
import { validateGenericExperimentConfig } from "../validation/genericValidator";
import { experimentScenarioRegistry } from "../../../physics/scenarios/scenarioRegistry";

const ids = ["spring_mass_oscillator", "simple_pendulum", "damped_oscillation", "wave_motion"] as const;
const value = (id: string, config: Record<string, unknown>, measurementId: string): number => {
  const measurement = calculateAnalyticalResults(id, config).find(({ id: resultId }) => resultId === measurementId);
  expect(measurement, `${id}.${measurementId}`).toBeDefined();
  return measurement!.value;
};

describe("Batch 3 schemas and analytical formulas", () => {
  it("validates finite defaults and rejects invalid bounds", () => {
    for (const id of ids) {
      const schema = EXPERIMENT_CONFIG_SCHEMAS[id];
      const defaults = getDefaultConfigForExperiment(id);
      expect(validateGenericExperimentConfig(id, defaults)).toEqual({ valid: true, errors: [] });
      for (const field of schema.fields) {
        expect(defaults[field.name]).toBe(field.default);
        if (field.type !== "number") continue;
        expect(validateGenericExperimentConfig(id, { ...defaults, [field.name]: Number.NaN }).valid).toBe(false);
        if (field.min !== undefined) expect(validateGenericExperimentConfig(id, { ...defaults, [field.name]: field.min - 0.001 }).valid).toBe(false);
        if (field.max !== undefined) expect(validateGenericExperimentConfig(id, { ...defaults, [field.name]: field.max + 0.001 }).valid).toBe(false);
      }
    }
  });

  it("uses T = 2π√(m/k) for a spring-mass oscillator", () => {
    const config = { mass: 2, springConstant: 8, amplitude: 0.5, damping: 0 };
    expect(value("spring_mass_oscillator", config, "period")).toBeCloseTo(Math.PI, 12);
    expect(value("spring_mass_oscillator", config, "angular_frequency")).toBeCloseTo(2, 12);
    expect(value("spring_mass_oscillator", config, "maximum_velocity")).toBeCloseTo(1, 12);
  });

  it("uses T = 2π√(L/g) for the small-angle pendulum model", () => {
    const config = { length: 1, mass: 3, initialAngle: 10, gravity: 9.81 };
    expect(value("simple_pendulum", config, "period")).toBeCloseTo(2 * Math.PI / Math.sqrt(9.81), 12);
    expect(value("simple_pendulum", { ...config, mass: 10 }, "period")).toBeCloseTo(value("simple_pendulum", config, "period"), 12);
  });

  it("reports finite underdamped frequencies and handles zero damping", () => {
    const config = { mass: 1, springConstant: 80, dampingCoefficient: 1.5, initialDisplacement: 1 };
    const gamma = config.dampingCoefficient / (2 * config.mass);
    const omega0 = Math.sqrt(config.springConstant / config.mass);
    const omegaD = Math.sqrt(omega0 ** 2 - gamma ** 2);
    expect(value("damped_oscillation", config, "damping_ratio")).toBeCloseTo(gamma, 12);
    expect(value("damped_oscillation", config, "damped_frequency")).toBeCloseTo(omegaD, 12);
    expect(value("damped_oscillation", { ...config, dampingCoefficient: 0 }, "damped_frequency")).toBeCloseTo(omega0, 12);
    expect(calculateAnalyticalResults("damped_oscillation", config).every(({ value: result }) => Number.isFinite(result))).toBe(true);
  });

  it("uses wave speed v = fλ and preserves SI units", () => {
    const config = { frequency: 3, amplitude: 0.25, wavelength: 2 };
    expect(value("wave_motion", config, "wave_speed")).toBeCloseTo(6, 12);
    expect(value("wave_motion", config, "wavelength")).toBe(2);
    expect(value("wave_motion", config, "frequency")).toBe(3);
    expect(validateGenericExperimentConfig("wave_motion", { ...config, tension: 1, linearDensity: 0.1 }).valid).toBe(true);
  });

  it("keeps all four entries disconnected until M2 scenarios exist", () => {
    for (const id of ids) {
      expect(experimentScenarioRegistry.has(id)).toBe(false);
      expect(EXPERIMENT_REGISTRY.find((entry) => entry.id === id)).toMatchObject({ status: "ui_ready", available: false });
    }
  });
});
