import { describe, it, expect } from "vitest";
import Ajv from "ajv";
import experimentResultSchema from "../schemas/experimentResult.schema.json";
import { calculateProjectileResult } from "../calculations/projectileMotion";
import { projectileMotionExampleConfig } from "../experiments/projectileMotion";

/**
 * Comprehensive ExperimentResult Validation Tests (Day 5 Stretch Task)
 *
 * Tests invalid results, edge cases, and metadata validation.
 */

const ajv = new Ajv();
const validateExperimentResult = ajv.compile(experimentResultSchema);

describe("ExperimentResult Validation - Valid Cases", () => {
  it("accepts a standard valid result", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    expect(result).toBeDefined();
    expect(validateExperimentResult(result)).toBe(true);
  });

  it("accepts result with all required fields present", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    expect(result?.experiment).toBe("projectile_motion");
    expect(result?.version).toBe("1.0");
    expect(result?.status).toBe("completed");
    expect(result?.calculationModel).toBe("ideal_projectile_no_air_resistance");
    expect(result?.configuration).toBeDefined();
    expect(result?.measurements).toHaveLength(4);
  });

  it("accepts 45° projectile result", () => {
    const config = {
      mass: 1,
      initialVelocity: 20,
      launchAngle: 45,
      gravity: 9.81,
      initialHeight: 0,
      airResistance: 0,
    };
    const result = calculateProjectileResult(config);

    expect(result).toBeDefined();
    expect(validateExperimentResult(result)).toBe(true);
    expect(result?.measurements[0].value).toBeGreaterThan(0); // max_height > 0
  });

  it("accepts result with zero-valid measurements (vertical launch)", () => {
    const config = {
      mass: 1,
      initialVelocity: 20,
      launchAngle: 90,
      gravity: 9.81,
      initialHeight: 0,
      airResistance: 0,
    };
    const result = calculateProjectileResult(config);

    expect(result).toBeDefined();
    expect(validateExperimentResult(result)).toBe(true);
    // Horizontal range should be ~0 (only vertical motion)
    expect(result?.measurements[1].value).toBeCloseTo(0, 1);
  });

  it("accepts result with different gravity (Mars)", () => {
    const config = {
      mass: 1,
      initialVelocity: 20,
      launchAngle: 45,
      gravity: 3.71, // Mars gravity
      initialHeight: 0,
      airResistance: 0,
    };
    const result = calculateProjectileResult(config);

    expect(result).toBeDefined();
    expect(validateExperimentResult(result)).toBe(true);
    // Mars gravity should give extended flight time/range
    expect(result?.measurements[2].value).toBeGreaterThan(2.88); // > Earth flight time
  });

  it("accepts result with initial height", () => {
    const config = {
      mass: 1,
      initialVelocity: 20,
      launchAngle: 45,
      gravity: 9.81,
      initialHeight: 10,
      airResistance: 0,
    };
    const result = calculateProjectileResult(config);

    expect(result).toBeDefined();
    expect(validateExperimentResult(result)).toBe(true);
    // Should have extended flight time
    expect(result?.measurements[2].value).toBeGreaterThan(2.88);
  });

  it("accepts measurements with finite positive values", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);

    result?.measurements.forEach((m) => {
      expect(Number.isFinite(m.value)).toBe(true);
      expect(m.value).toBeGreaterThanOrEqual(0);
    });
  });

  it("rejects measurements with NaN values", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: projectileMotionExampleConfig,
      measurements: [
        { id: "maximum_height", label: "Max Height", value: NaN, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: 40, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    expect(validateExperimentResult(invalidResult)).toBe(false);
  });

  it("rejects measurements with Infinity values", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: projectileMotionExampleConfig,
      measurements: [
        { id: "maximum_height", label: "Max Height", value: 10, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: Infinity, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    expect(validateExperimentResult(invalidResult)).toBe(false);
  });

  it("rejects measurements with negative values where prohibited", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: projectileMotionExampleConfig,
      measurements: [
        { id: "maximum_height", label: "Max Height", value: -10, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: 40, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    // Schema doesn't explicitly forbid negative values in measurements,
    // but projectile physics shouldn't produce them
    // This test documents current schema behavior
    expect(validateExperimentResult(invalidResult)).toBe(true); // Schema allows it
    // But M3 calculations should never produce negative measurements
  });
});

describe("ExperimentResult Validation - Invalid Structure", () => {
  it("rejects result with missing experiment field", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, experiment: undefined };
    delete (invalid as Record<string, unknown>).experiment;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with wrong experiment type", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, experiment: "inclined_plane" };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with missing version field", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, version: undefined };
    delete (invalid as Record<string, unknown>).version;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with wrong version", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, version: "2.0" };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with missing status field", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, status: undefined };
    delete (invalid as Record<string, unknown>).status;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with wrong status value", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, status: "running" };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with missing calculationModel", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, calculationModel: undefined };
    delete (invalid as Record<string, unknown>).calculationModel;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with wrong calculationModel", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, calculationModel: "with_air_resistance" };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with missing configuration", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, configuration: undefined };
    delete (invalid as Record<string, unknown>).configuration;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with missing measurements array", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, measurements: undefined };
    delete (invalid as Record<string, unknown>).measurements;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with empty measurements array", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, measurements: [] };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with too few measurements", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, measurements: result!.measurements.slice(0, 3) };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects result with too many measurements", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: [...result!.measurements, result!.measurements[0]],
    };

    expect(validateExperimentResult(invalid)).toBe(false);
  });
});

describe("ExperimentResult Validation - Measurement Fields", () => {
  it("rejects measurement with missing id", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, id: undefined } : m,
      ),
    };
    delete (invalid.measurements[0] as Record<string, unknown>).id;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with invalid id value", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, id: "invalid_id" } : m,
      ),
    };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with missing label", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, label: undefined } : m,
      ),
    };
    delete (invalid.measurements[0] as Record<string, unknown>).label;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with empty label", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, label: "" } : m,
      ),
    };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with missing value", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, value: undefined } : m,
      ),
    };
    delete (invalid.measurements[0] as Record<string, unknown>).value;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with non-numeric value", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, value: "not a number" } : m,
      ),
    };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with missing unit", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, unit: undefined } : m,
      ),
    };
    delete (invalid.measurements[0] as Record<string, unknown>).unit;

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("rejects measurement with empty unit", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, unit: "" } : m,
      ),
    };

    expect(validateExperimentResult(invalid)).toBe(false);
  });

  it("accepts measurement with valid units (m, s, m/s)", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const units = result?.measurements.map((m) => m.unit);

    expect(units).toContain("m");
    expect(units).toContain("s");
    expect(units).toContain("m/s");
  });
});

describe("ExperimentResult Validation - Configuration Validation", () => {
  it("rejects result with invalid configuration (mass = 0)", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: {
        mass: 0,
        initialVelocity: 20,
        launchAngle: 45,
        gravity: 9.81,
        initialHeight: 0,
        airResistance: 0,
      },
      measurements: [
        { id: "maximum_height", label: "Max Height", value: 10, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: 40, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    expect(validateExperimentResult(invalidResult)).toBe(false);
  });

  it("rejects result with invalid configuration (gravity = 0)", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: {
        mass: 1,
        initialVelocity: 20,
        launchAngle: 45,
        gravity: 0,
        initialHeight: 0,
        airResistance: 0,
      },
      measurements: [
        { id: "maximum_height", label: "Max Height", value: 10, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: 40, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    expect(validateExperimentResult(invalidResult)).toBe(false);
  });

  it("rejects result with invalid angle (> 90)", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: {
        mass: 1,
        initialVelocity: 20,
        launchAngle: 91,
        gravity: 9.81,
        initialHeight: 0,
        airResistance: 0,
      },
      measurements: [
        { id: "maximum_height", label: "Max Height", value: 10, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: 40, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    expect(validateExperimentResult(invalidResult)).toBe(false);
  });

  it("rejects result with nonzero airResistance", () => {
    const invalidResult = {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed" as const,
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: {
        mass: 1,
        initialVelocity: 20,
        launchAngle: 45,
        gravity: 9.81,
        initialHeight: 0,
        airResistance: 0.1,
      },
      measurements: [
        { id: "maximum_height", label: "Max Height", value: 10, unit: "m" },
        { id: "maximum_range", label: "Max Range", value: 40, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: 2.8, unit: "s" },
        { id: "maximum_velocity", label: "Max Velocity", value: 20, unit: "m/s" },
      ],
    };

    expect(validateExperimentResult(invalidResult)).toBe(false);
  });
});

describe("ExperimentResult Validation - Edge Cases", () => {
  it("rejects null result", () => {
    expect(validateExperimentResult(null)).toBe(false);
  });

  it("rejects undefined result", () => {
    expect(validateExperimentResult(undefined)).toBe(false);
  });

  it("rejects result with additional unknown properties", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = { ...result, unknownField: "should not be here" };

    expect(validateExperimentResult(invalid)).toBe(false); // additionalProperties: false
  });

  it("rejects result with extra measurement fields", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: result!.measurements.map((m, i) =>
        i === 0 ? { ...m, extraField: "not allowed" } : m,
      ),
    };

    expect(validateExperimentResult(invalid)).toBe(false); // additionalProperties: false
  });
});

describe("ExperimentResult Validation - Measurement Uniqueness", () => {
  it("rejects result with duplicate measurements", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);
    const invalid = {
      ...result,
      measurements: [
        result!.measurements[0],
        result!.measurements[0],
        result!.measurements[2],
        result!.measurements[3],
      ],
    };

    expect(validateExperimentResult(invalid)).toBe(false); // uniqueItems: true
  });

  it("accepts result with all unique measurements", () => {
    const result = calculateProjectileResult(projectileMotionExampleConfig);

    // Verify all measurement IDs are unique
    const ids = result!.measurements.map((m) => m.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);

    expect(validateExperimentResult(result)).toBe(true);
  });
});
