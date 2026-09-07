import { describe, expect, it } from "vitest";
import { projectileMotionExampleConfig } from "../experiments/projectileMotion";
import {
  createProjectileMotionExperiment,
  createProjectileMotionResult,
  validateProjectileMotionConfig,
} from "../validation/experimentValidator";

describe("validateProjectileMotionConfig", () => {
  it("passes a valid configuration", () => {
    expect(validateProjectileMotionConfig(projectileMotionExampleConfig)).toEqual({
      valid: true,
      errors: [],
    });
  });

  it("reports a root validation error for non-object input", () => {
    expect(validateProjectileMotionConfig(null)).toEqual({
      valid: false,
      errors: [
        {
          field: "$",
          message: "Configuration must be an object containing projectile fields.",
        },
      ],
    });
  });

  it("creates a clean experiment object from valid input", () => {
    const result = createProjectileMotionExperiment({
      ...projectileMotionExampleConfig,
      unexpected: "removed",
    });

    expect(result).toEqual({
      valid: true,
      errors: [],
      experiment: {
        experiment: "projectile_motion",
        version: "1.0",
        ...projectileMotionExampleConfig,
      },
    });
    expect(result.experiment).not.toHaveProperty("unexpected");
  });

  it("does not create an experiment from invalid input", () => {
    expect(createProjectileMotionExperiment({ ...projectileMotionExampleConfig, gravity: 0 })).toEqual({
      valid: false,
      errors: [{ field: "gravity", message: "Gravity must be greater than 0." }],
    });
  });

  it("rejects nonzero air resistance for the ideal calculation result", () => {
    const experiment = createProjectileMotionExperiment({
      ...projectileMotionExampleConfig,
      airResistance: 0.1,
    }).experiment!;
    expect(createProjectileMotionResult(experiment, [])).toEqual({
      valid: false,
      errors: [
        {
          field: "airResistance",
          message: "The ideal projectile calculation requires zero air resistance.",
        },
      ],
    });
  });

  it("rejects incomplete measurement results", () => {
    const experiment = createProjectileMotionExperiment(projectileMotionExampleConfig).experiment!;

    expect(createProjectileMotionResult(experiment, [])).toEqual({
      valid: false,
      errors: [
        {
          field: "$",
          message: "Experiment results must contain one finite value for every defined measurement.",
        },
      ],
    });
  });

  it.each([
    ["mass", { mass: 0 }],
    ["initialVelocity", { initialVelocity: -1 }],
    ["launchAngle", { launchAngle: 91 }],
    ["gravity", { gravity: -1 }],
    ["initialHeight", { initialHeight: -1 }],
    ["airResistance", { airResistance: -1 }],
  ] as const)("rejects invalid %s", (field, change) => {
    const result = validateProjectileMotionConfig({
      ...projectileMotionExampleConfig,
      ...change,
    });

    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.field === field)).toBe(true);
  });

  it.each([
    ["missing mass", { ...projectileMotionExampleConfig, mass: undefined }],
    ["infinite gravity", { ...projectileMotionExampleConfig, gravity: Infinity }],
    ["NaN velocity", { ...projectileMotionExampleConfig, initialVelocity: Number.NaN }],
  ])("rejects %s", (_description, config) => {
    expect(validateProjectileMotionConfig(config).valid).toBe(false);
  });
});
