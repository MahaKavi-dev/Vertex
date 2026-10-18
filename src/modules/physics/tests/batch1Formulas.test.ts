import { describe, expect, it } from "vitest";
import { getDefaultConfigForExperiment } from "../../experiments/experimentConfigSchemas";
import { EXPERIMENT_REGISTRY } from "../../experiments/experimentRegistry";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";
import { validateGenericExperimentConfig } from "../validation/genericValidator";
import { experimentScenarioRegistry } from "../../../physics/scenarios/scenarioRegistry";

const resultsFor = (id: string, config: Record<string, unknown>) => calculateAnalyticalResults(id, config);
const valueFor = (id: string, config: Record<string, unknown>, measurement: string) => {
  const result = resultsFor(id, config).find((item) => item.id === measurement);
  expect(result, `${id}.${measurement}`).toBeDefined();
  return result!;
};

describe("Batch 1 analytical formulas", () => {
  it("calculates signed work from force, distance, and angle in SI units", () => {
    const config = { force: 20, distance: 5, angle: 60 };
    expect(valueFor("work_done", config, "work_done").value).toBeCloseTo(50, 12);
    expect(valueFor("work_done", config, "work_done").unit).toBe("J");
    expect(valueFor("work_done", { ...config, angle: 90 }, "work_done").value).toBeCloseTo(0, 12);
    expect(valueFor("work_done", { ...config, angle: 120 }, "work_done").value).toBeCloseTo(-50, 12);
  });

  it("converts gravitational potential energy to bottom kinetic energy without friction", () => {
    const config = { mass: 2, initialHeight: 4, gravity: 10 };
    expect(valueFor("potential_to_kinetic", config, "potential_energy")).toMatchObject({ value: 80, unit: "J" });
    expect(valueFor("potential_to_kinetic", config, "kinetic_energy").value).toBeCloseTo(80, 12);
    expect(valueFor("potential_to_kinetic", config, "final_velocity")).toMatchObject({ value: Math.sqrt(80), unit: "m/s" });
    expect(valueFor("potential_to_kinetic", { ...config, initialHeight: 0 }, "final_velocity").value).toBe(0);
  });

  it("calculates spring energy and launch speed from conserved energy", () => {
    const config = { springConstant: 200, displacement: 0.3, mass: 2 };
    expect(valueFor("spring_potential", config, "spring_potential_energy")).toMatchObject({ value: 9, unit: "J" });
    expect(valueFor("spring_potential", config, "maximum_velocity")).toMatchObject({ value: 3, unit: "m/s" });
    expect(valueFor("spring_potential", { ...config, displacement: 0 }, "maximum_velocity").value).toBe(0);
  });

  it("conserves momentum and kinetic energy in the specified 1D elastic collision", () => {
    const config = { mass1: 2, velocity1: 5, mass2: 3, velocity2: -1, restitution: 1 };
    const results = resultsFor("elastic_collision", config);
    expect(valueFor("elastic_collision", config, "final_velocity_1")).toMatchObject({ value: -2.2, unit: "m/s" });
    expect(valueFor("elastic_collision", config, "final_velocity_2")).toMatchObject({ value: 3.8, unit: "m/s" });
    const initialMomentum = config.mass1 * config.velocity1 + config.mass2 * config.velocity2;
    const finalMomentum = config.mass1 * results.find(({ id }) => id === "final_velocity_1")!.value
      + config.mass2 * results.find(({ id }) => id === "final_velocity_2")!.value;
    const initialEnergy = 0.5 * config.mass1 * config.velocity1 ** 2 + 0.5 * config.mass2 * config.velocity2 ** 2;
    const finalEnergy = 0.5 * config.mass1 * (-2.2) ** 2 + 0.5 * config.mass2 * 3.8 ** 2;
    expect(finalMomentum).toBeCloseTo(initialMomentum, 12);
    expect(finalEnergy).toBeCloseTo(initialEnergy, 12);
  });

  it("uses the shared velocity and reports lost kinetic energy for a perfectly inelastic collision", () => {
    const config = { mass1: 2, velocity1: 5, mass2: 3, velocity2: -1, restitution: 0 };
    const sharedVelocity = (2 * 5 + 3 * -1) / 5;
    expect(valueFor("inelastic_collision", config, "final_velocity_1")).toMatchObject({ value: sharedVelocity, unit: "m/s" });
    expect(valueFor("inelastic_collision", config, "final_velocity_2")).toMatchObject({ value: sharedVelocity, unit: "m/s" });
    expect(valueFor("inelastic_collision", config, "energy_lost")).toMatchObject({ value: 21.6, unit: "J" });
    expect(validateGenericExperimentConfig("inelastic_collision", { ...config, restitution: 0.5 }).valid).toBe(false);
  });

  it("applies wall restitution as a reversed signed velocity and speed magnitude", () => {
    const config = { mass: 2, initialVelocity: 10, restitution: 0.6 };
    expect(valueFor("ball_vs_wall", config, "rebound_velocity")).toMatchObject({ value: -6, unit: "m/s" });
    expect(Math.abs(valueFor("ball_vs_wall", config, "rebound_velocity").value)).toBe(0.6 * config.initialVelocity);
    expect(Math.abs(valueFor("ball_vs_wall", { ...config, restitution: 0 }, "rebound_velocity").value)).toBe(0);
  });

  it.each(["work_done", "potential_to_kinetic", "spring_potential", "elastic_collision", "inelastic_collision", "ball_vs_wall"])(
    "keeps %s disabled until its M2 scenario is registered",
    (id) => {
      expect(experimentScenarioRegistry.has(id)).toBe(false);
      expect(EXPERIMENT_REGISTRY.find((entry) => entry.id === id)).toMatchObject({ status: "ui_ready", available: false });
      expect(validateGenericExperimentConfig(id, getDefaultConfigForExperiment(id)).valid).toBe(true);
    },
  );
});
