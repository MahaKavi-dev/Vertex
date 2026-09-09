import Ajv from "ajv";
import { describe, expect, it } from "vitest";
import projectileMotionSchema from "../schemas/projectileMotion.schema.json";
import experimentResultSchema from "../schemas/experimentResult.schema.json";
import {
  projectileMotionExampleConfig,
  projectileMotionExperiment,
} from "../experiments/projectileMotion";
import { projectileMotionMeasurements } from "../measurements/measurementDefinitions";
import {
  calculateMeasurementResults,
  calculateProjectileMeasurements,
} from "../calculations/projectileMotion";
import { createProjectileMotionResult } from "../validation/experimentValidator";

describe("Projectile Motion foundation", () => {
  it("defines the expected experiment metadata and example", () => {
    expect(projectileMotionExperiment).toEqual({
      experiment: "projectile_motion",
      version: "1.0",
      ...projectileMotionExampleConfig,
    });
  });

  it("defines the expected measurements", () => {
    expect(projectileMotionMeasurements).toEqual([
      { id: "maximum_height", label: "Maximum Height", unit: "m" },
      { id: "maximum_range", label: "Maximum Range", unit: "m" },
      { id: "flight_time", label: "Flight Time", unit: "s" },
      { id: "maximum_velocity", label: "Maximum Velocity", unit: "m/s" },
    ]);
  });

  it("accepts a valid configuration with the versioned schema", () => {
    const validate = new Ajv().compile(projectileMotionSchema);

    expect(
      validate({
        experiment: "projectile_motion",
        version: "1.0",
        ...projectileMotionExampleConfig,
      }),
    ).toBe(true);
  });

  it("rejects an invalid configuration with the versioned schema", () => {
    const validate = new Ajv().compile(projectileMotionSchema);

    expect(
      validate({
        experiment: "projectile_motion",
        version: "1.0",
        ...projectileMotionExampleConfig,
        mass: 0,
      }),
    ).toBe(false);
  });

  it("produces a storage-ready ExperimentResult accepted by its schema", () => {
    const result = createProjectileMotionResult(
      projectileMotionExperiment,
      calculateMeasurementResults(projectileMotionExperiment),
    );
    const validate = new Ajv().compile(experimentResultSchema);

    expect(result.valid).toBe(true);
    expect(validate(result.result)).toBe(true);
    expect(result.result).toEqual({
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed",
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: projectileMotionExampleConfig,
      measurements: [
        { id: "maximum_height", label: "Maximum Height", unit: "m", value: expect.any(Number) },
        { id: "maximum_range", label: "Maximum Range", unit: "m", value: expect.any(Number) },
        { id: "flight_time", label: "Flight Time", unit: "s", value: expect.any(Number) },
        { id: "maximum_velocity", label: "Maximum Velocity", unit: "m/s", value: expect.any(Number) },
      ],
    });
  });

  it("rejects result data with invalid configuration or extra fields", () => {
    const validate = new Ajv().compile(experimentResultSchema);
    const result = createProjectileMotionResult(
      projectileMotionExperiment,
      calculateMeasurementResults(projectileMotionExperiment),
    ).result!;

    expect(validate({ ...result, extra: true })).toBe(false);
    expect(validate({ ...result, configuration: { ...result.configuration, gravity: 0 } })).toBe(false);
  });

  it("keeps the measurement structure aligned with the numeric calculations", () => {
    const values = calculateProjectileMeasurements(projectileMotionExampleConfig);
    const records = calculateMeasurementResults(projectileMotionExampleConfig);

    expect(records).toEqual([
      { id: "maximum_height", label: "Maximum Height", unit: "m", value: values.maximum_height },
      { id: "maximum_range", label: "Maximum Range", unit: "m", value: values.maximum_range },
      { id: "flight_time", label: "Flight Time", unit: "s", value: values.flight_time },
      { id: "maximum_velocity", label: "Maximum Velocity", unit: "m/s", value: values.maximum_velocity },
    ]);
  });
});
