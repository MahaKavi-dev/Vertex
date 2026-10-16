import Ajv from "ajv";
import { describe, expect, it } from "vitest";
import { getDefaultConfigForExperiment } from "../../experiments/experimentConfigSchemas";
import experimentResultSchema from "../schemas/experimentResult.schema.json";
import { calculateProjectileResult } from "../calculations/projectileMotion";
import { projectileMotionExampleConfig } from "../experiments/projectileMotion";
import { createGenericExperimentResult, validateExperimentResult } from "../validation/genericResultValidator";

const validateSchema = new Ajv().compile(experimentResultSchema);
const experimentIds = [
  "horizontal_projectile",
  "angled_projectile",
  "vertical_throw",
  "elevated_projectile",
  "falling_object",
  "constant_force",
  "different_masses",
  "opposing_forces",
  "frictionless_incline",
  "incline_with_friction",
  "critical_angle",
] as const;

describe("common ExperimentResult contract for the required M3 experiments", () => {
  it.each(experimentIds)("creates and validates the shared result for %s", (experimentId) => {
    const factory = createGenericExperimentResult(experimentId, getDefaultConfigForExperiment(experimentId));

    expect(factory.valid).toBe(true);
    expect(factory.errors).toEqual([]);
    expect(factory.result).toBeDefined();
    expect(factory.result).toMatchObject({
      experiment: experimentId,
      version: "1.0",
      status: "completed",
    });
    expect(validateSchema(factory.result)).toBe(true);
    expect(validateExperimentResult(factory.result)).toBe(true);
    expect(factory.result!.measurements.length).toBeGreaterThan(0);
    expect(factory.result!.measurements.every((measurement) =>
      measurement.id.length > 0
      && measurement.label.length > 0
      && typeof measurement.unit === "string"
      && Number.isFinite(measurement.value),
    )).toBe(true);
  });

  it("keeps the legacy projectile_motion result payload valid", () => {
    const legacyResult = calculateProjectileResult(projectileMotionExampleConfig);

    expect(legacyResult).toBeDefined();
    expect(validateSchema(legacyResult)).toBe(true);
    expect(validateExperimentResult(legacyResult)).toBe(true);
  });

  it("rejects malformed common results", () => {
    const factory = createGenericExperimentResult(
      "horizontal_projectile",
      getDefaultConfigForExperiment("horizontal_projectile"),
    );
    const result = factory.result!;

    expect(validateSchema({ ...result, summary: "uncontracted field" })).toBe(false);
    expect(validateSchema({ ...result, configuration: { ...result.configuration, mass: 0 } })).toBe(false);
    expect(validateSchema({ ...result, measurements: result.measurements.slice(1) })).toBe(false);

    const incorrectMeasurement = {
      ...result,
      measurements: result.measurements.map((measurement, index) =>
        index === 0 ? { ...measurement, value: measurement.value + 1 } : measurement,
      ),
    };
    expect(validateSchema(incorrectMeasurement)).toBe(true);
    expect(validateExperimentResult(incorrectMeasurement)).toBe(false);
  });

  it("rejects invalid configurations and unsupported result identifiers", () => {
    expect(createGenericExperimentResult("falling_object", {
      ...getDefaultConfigForExperiment("falling_object"),
      gravity: Number.POSITIVE_INFINITY,
    }).valid).toBe(false);
    expect(createGenericExperimentResult("projectile_motion", projectileMotionExampleConfig).valid).toBe(false);
  });
});
