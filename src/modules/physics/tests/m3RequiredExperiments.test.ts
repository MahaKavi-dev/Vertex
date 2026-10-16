import { describe, expect, it } from "vitest";
import {
  EXPERIMENT_CONFIG_SCHEMAS,
  getDefaultConfigForExperiment,
} from "../../experiments/experimentConfigSchemas";
import { EXPERIMENT_REGISTRY } from "../../experiments/experimentRegistry";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";
import { validateGenericExperimentConfig } from "../validation/genericValidator";
import { experimentScenarioRegistry } from "../../../physics/scenarios/scenarioRegistry";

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

const measurementValue = (
  experimentId: string,
  config: Record<string, unknown>,
  measurementId: string,
): number => {
  const measurement = calculateAnalyticalResults(experimentId, config)
    .find((candidate) => candidate.id === measurementId);
  expect(measurement, `${experimentId}.${measurementId}`).toBeDefined();
  return measurement!.value;
};

describe("M3 required experiment schemas and validation", () => {
  it.each(experimentIds)("provides a valid, finite default for %s", (experimentId) => {
    const schema = EXPERIMENT_CONFIG_SCHEMAS[experimentId];
    const config = getDefaultConfigForExperiment(experimentId);

    expect(schema).toBeDefined();
    expect(schema.experimentId).toBe(experimentId);
    expect(validateGenericExperimentConfig(experimentId, config)).toEqual({ valid: true, errors: [] });
    for (const field of schema.fields) {
      expect(config[field.name]).toBe(field.default);
      if (field.type === "number") expect(Number.isFinite(config[field.name])).toBe(true);
    }
  });

  const numericFields = experimentIds.flatMap((experimentId) =>
    EXPERIMENT_CONFIG_SCHEMAS[experimentId].fields
      .filter((field) => field.type === "number")
      .map((field) => [experimentId, field.name, field.min, field.max] as const),
  );

  it.each(numericFields)("rejects non-finite %s.%s", (experimentId, fieldName) => {
    const defaults = getDefaultConfigForExperiment(experimentId);
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(validateGenericExperimentConfig(experimentId, { ...defaults, [fieldName]: value }).valid).toBe(false);
    }
  });

  it.each(numericFields)("rejects out-of-range values for %s.%s", (experimentId, fieldName, min, max) => {
    const defaults = getDefaultConfigForExperiment(experimentId);
    if (min !== undefined) {
      expect(validateGenericExperimentConfig(experimentId, { ...defaults, [fieldName]: min - 0.001 }).valid).toBe(false);
    }
    if (max !== undefined) {
      expect(validateGenericExperimentConfig(experimentId, { ...defaults, [fieldName]: max + 0.001 }).valid).toBe(false);
    }
  });

  const requiredFields = experimentIds.flatMap((experimentId) =>
    EXPERIMENT_CONFIG_SCHEMAS[experimentId].fields.map((field) => [experimentId, field.name] as const),
  );

  it.each(requiredFields)("rejects missing required field %s.%s", (experimentId, fieldName) => {
    const config = { ...getDefaultConfigForExperiment(experimentId) };
    delete config[fieldName];

    expect(validateGenericExperimentConfig(experimentId, config).valid).toBe(false);
  });

  it("rejects unknown experiment IDs instead of validating them as angled projectiles", () => {
    expect(validateGenericExperimentConfig("not_an_experiment", getDefaultConfigForExperiment("angled_projectile")).valid)
      .toBe(false);
  });

  it.each(experimentIds)("keeps M2 scenario availability and UI registry status accurate for %s", (experimentId) => {
    const registryEntry = EXPERIMENT_REGISTRY.find((experiment) => experiment.id === experimentId);
    expect(experimentScenarioRegistry.has(experimentId)).toBe(true);
    expect(registryEntry).toBeDefined();
    expect(registryEntry!.status).toBe("connected");
    expect(registryEntry!.simulator.available).toBe(true);
  });

  it("keeps unsupported experiments disabled and absent from scenario registry", () => {
    const unsupportedIds = [
      "work_done",
      "potential_to_kinetic",
      "spring_potential",
      "elastic_collision",
      "inelastic_collision",
      "ball_vs_wall",
      "uniform_circular_motion",
      "rotational_motion",
      "torque_and_balance",
      "lever_experiment",
      "spring_mass_oscillator",
      "simple_pendulum",
      "damped_oscillation",
      "wave_motion",
    ];
    for (const id of unsupportedIds) {
      const entry = EXPERIMENT_REGISTRY.find((e) => e.id === id);
      expect(entry).toBeDefined();
      expect(entry!.status).toBe("ui_ready");
      expect(entry!.available).toBe(false);
      expect(entry!.simulator.available).toBe(false);
      expect(experimentScenarioRegistry.has(id)).toBe(false);
    }
  });

  it("accepts zero-height drops and frictionless critical-angle limits", () => {
    expect(validateGenericExperimentConfig("falling_object", {
      ...getDefaultConfigForExperiment("falling_object"),
      initialHeight: 0,
    }).valid).toBe(true);
    expect(validateGenericExperimentConfig("different_masses", {
      ...getDefaultConfigForExperiment("different_masses"),
      initialHeight: 0,
    }).valid).toBe(true);
    expect(validateGenericExperimentConfig("critical_angle", {
      ...getDefaultConfigForExperiment("critical_angle"),
      staticFriction: 0,
    }).valid).toBe(true);
  });
});

describe("M3 analytical formulas", () => {
  it("matches independently calculated projectile results and SI units", () => {
    const horizontal = { mass: 1, initialVelocity: 10, launchAngle: 0, gravity: 10, initialHeight: 5, airResistance: 0 };
    expect(measurementValue("horizontal_projectile", horizontal, "maximum_height")).toBeCloseTo(5, 10);
    expect(measurementValue("horizontal_projectile", horizontal, "maximum_range")).toBeCloseTo(10, 10);
    expect(measurementValue("horizontal_projectile", horizontal, "flight_time")).toBeCloseTo(1, 10);
    expect(measurementValue("horizontal_projectile", horizontal, "maximum_velocity")).toBeCloseTo(Math.sqrt(200), 10);

    const angled = { ...horizontal, initialVelocity: 10, launchAngle: 30, initialHeight: 0 };
    expect(measurementValue("angled_projectile", angled, "maximum_height")).toBeCloseTo(1.25, 10);
    expect(measurementValue("angled_projectile", angled, "maximum_range")).toBeCloseTo(5 * Math.sqrt(3), 10);
    expect(measurementValue("angled_projectile", angled, "flight_time")).toBeCloseTo(1, 10);
    expect(measurementValue("angled_projectile", angled, "maximum_velocity")).toBeCloseTo(10, 10);

    const vertical = { ...horizontal, initialVelocity: 20, launchAngle: 90, initialHeight: 0 };
    expect(measurementValue("vertical_throw", vertical, "maximum_height")).toBeCloseTo(20, 10);
    expect(measurementValue("vertical_throw", vertical, "maximum_range")).toBeCloseTo(0, 10);
    expect(measurementValue("vertical_throw", vertical, "flight_time")).toBeCloseTo(4, 10);
    expect(measurementValue("vertical_throw", vertical, "maximum_velocity")).toBeCloseTo(20, 10);

    const elevated = { ...angled, initialHeight: 15 };
    const flightTime = (1 + Math.sqrt(13)) / 2;
    expect(measurementValue("elevated_projectile", elevated, "maximum_height")).toBeCloseTo(16.25, 10);
    expect(measurementValue("elevated_projectile", elevated, "maximum_range")).toBeCloseTo(5 * Math.sqrt(3) * flightTime, 10);
    expect(measurementValue("elevated_projectile", elevated, "flight_time")).toBeCloseTo(flightTime, 10);
    expect(measurementValue("elevated_projectile", elevated, "maximum_velocity")).toBeCloseTo(20, 10);
  });

  it("matches free-fall, force, and opposing-force results with signed acceleration", () => {
    const falling = { mass: 5, initialHeight: 20, initialVelocity: 0, gravity: 10 };
    expect(measurementValue("falling_object", falling, "flight_time")).toBeCloseTo(2, 10);
    expect(measurementValue("falling_object", falling, "impact_velocity")).toBeCloseTo(20, 10);
    expect(measurementValue("falling_object", falling, "acceleration")).toBeCloseTo(10, 10);

    const differentMasses = { mass1: 2, mass2: 10, initialHeight: 20, gravity: 10 };
    expect(measurementValue("different_masses", differentMasses, "fall_time")).toBeCloseTo(2, 10);
    expect(measurementValue("different_masses", differentMasses, "impact_speed")).toBeCloseTo(20, 10);

    const constantForce = { mass: 5, appliedForce: 20, duration: 3, friction: 0 };
    expect(measurementValue("constant_force", constantForce, "acceleration")).toBeCloseTo(4, 10);
    expect(measurementValue("constant_force", constantForce, "final_velocity")).toBeCloseTo(12, 10);
    expect(measurementValue("constant_force", constantForce, "distance_traveled")).toBeCloseTo(18, 10);
    expect(measurementValue("constant_force", constantForce, "work_done")).toBeCloseTo(360, 10);

    const opposing = { mass: 5, force1: 40, force2: 100, duration: 4 };
    expect(measurementValue("opposing_forces", opposing, "net_force")).toBeCloseTo(-60, 10);
    expect(measurementValue("opposing_forces", opposing, "acceleration")).toBeCloseTo(-12, 10);
    expect(measurementValue("opposing_forces", opposing, "final_velocity")).toBeCloseTo(-48, 10);
    expect(measurementValue("opposing_forces", opposing, "distance_traveled")).toBeCloseTo(96, 10);
  });

  it("matches incline acceleration, sliding kinematics, and static critical angle", () => {
    const frictionless = { mass: 2, angle: 30, length: 10, gravity: 10, friction: 0 };
    expect(measurementValue("frictionless_incline", frictionless, "acceleration")).toBeCloseTo(5, 10);
    expect(measurementValue("frictionless_incline", frictionless, "final_velocity")).toBeCloseTo(10, 10);
    expect(measurementValue("frictionless_incline", frictionless, "time_to_bottom")).toBeCloseTo(2, 10);
    expect(measurementValue("frictionless_incline", frictionless, "distance_traveled")).toBeCloseTo(10, 10);

    const angle = Math.atan2(4, 3) * 180 / Math.PI;
    const withFriction = { mass: 2, angle, length: 3, gravity: 10, friction: 1 / 3 };
    expect(measurementValue("incline_with_friction", withFriction, "acceleration")).toBeCloseTo(6, 9);
    expect(measurementValue("incline_with_friction", withFriction, "final_velocity")).toBeCloseTo(6, 9);
    expect(measurementValue("incline_with_friction", withFriction, "time_to_bottom")).toBeCloseTo(1, 9);

    const critical = { mass: 2, staticFriction: 0.75, gravity: 10 };
    expect(measurementValue("critical_angle", critical, "critical_angle")).toBeCloseTo(36.8698976458, 8);
    expect(measurementValue("critical_angle", critical, "static_friction_coeff")).toBeCloseTo(0.75, 10);
  });

  it("handles valid zero cases without non-finite results", () => {
    const zeroDrop = { mass: 1, initialHeight: 0, initialVelocity: 0, gravity: 10 };
    expect(measurementValue("falling_object", zeroDrop, "flight_time")).toBe(0);
    expect(measurementValue("falling_object", zeroDrop, "impact_velocity")).toBe(0);

    const stationaryProjectile = {
      mass: 1,
      initialVelocity: 0,
      launchAngle: 0,
      gravity: 10,
      initialHeight: 5,
      airResistance: 0,
    };
    expect(measurementValue("horizontal_projectile", stationaryProjectile, "maximum_range")).toBe(0);
    expect(measurementValue("horizontal_projectile", stationaryProjectile, "flight_time")).toBeCloseTo(1, 10);
    expect(measurementValue("horizontal_projectile", stationaryProjectile, "maximum_velocity")).toBeCloseTo(10, 10);

    const noForce = { mass: 5, appliedForce: 0, duration: 3, friction: 0 };
    expect(measurementValue("constant_force", noForce, "acceleration")).toBe(0);
    expect(measurementValue("constant_force", noForce, "final_velocity")).toBe(0);
    expect(measurementValue("constant_force", noForce, "distance_traveled")).toBe(0);
    expect(measurementValue("constant_force", noForce, "work_done")).toBe(0);

    const balanced = { mass: 5, force1: 40, force2: 40, duration: 4 };
    expect(measurementValue("opposing_forces", balanced, "net_force")).toBe(0);
    expect(measurementValue("opposing_forces", balanced, "distance_traveled")).toBe(0);

    const zeroFriction = { mass: 2, staticFriction: 0, gravity: 10 };
    expect(measurementValue("critical_angle", zeroFriction, "critical_angle")).toBe(0);

    const nonSliding = { mass: 5, angle: 30, length: 3, gravity: 10, friction: 1 };
    const results = calculateAnalyticalResults("incline_with_friction", nonSliding);
    expect(results.find(({ id }) => id === "acceleration")?.value).toBe(0);
    expect(results.find(({ id }) => id === "time_to_bottom")?.value).toBe(0);
    expect(results.find(({ id }) => id === "distance_traveled")?.value).toBe(0);
    expect(results.every(({ value }) => Number.isFinite(value))).toBe(true);
  });

  it.each(experimentIds)("does not calculate with missing or invalid input for %s", (experimentId) => {
    const config = { ...getDefaultConfigForExperiment(experimentId) };
    const fieldName = EXPERIMENT_CONFIG_SCHEMAS[experimentId].fields[0].name;
    delete config[fieldName];
    expect(calculateAnalyticalResults(experimentId, config)).toEqual([]);

    const invalidConfig = { ...getDefaultConfigForExperiment(experimentId), [fieldName]: Number.NaN };
    expect(calculateAnalyticalResults(experimentId, invalidConfig)).toEqual([]);
  });

  describe("critical_angle detailed physics limits and validation", () => {
    it("calculates normal critical angles across various coefficients", () => {
      const angles = [
        { mu: 0.25, expected: Math.atan(0.25) * 180 / Math.PI },
        { mu: 0.5, expected: Math.atan(0.5) * 180 / Math.PI },
        { mu: 0.75, expected: Math.atan(0.75) * 180 / Math.PI },
        { mu: 1.0, expected: 45 },
        { mu: 1.732, expected: Math.atan(1.732) * 180 / Math.PI },
      ];
      for (const { mu, expected } of angles) {
        const config = { mass: 2, staticFriction: mu, gravity: 9.81 };
        const results = calculateAnalyticalResults("critical_angle", config);
        const criticalAngle = results.find((r) => r.id === "critical_angle")?.value;
        const staticFriction = results.find((r) => r.id === "static_friction_coeff")?.value;
        expect(criticalAngle).toBeCloseTo(expected, 8);
        expect(staticFriction).toBe(mu);
        expect(results.every((r) => Number.isFinite(r.value))).toBe(true);
      }
    });

    it("verifies zero-friction limit produces 0 degree critical angle", () => {
      const config = { mass: 2, staticFriction: 0, gravity: 9.81 };
      const validation = validateGenericExperimentConfig("critical_angle", config);
      expect(validation.valid).toBe(true);
      const results = calculateAnalyticalResults("critical_angle", config);
      expect(results.find((r) => r.id === "critical_angle")?.value).toBe(0);
      expect(results.find((r) => r.id === "static_friction_coeff")?.value).toBe(0);
    });

    it("verifies upper boundary static friction produces finite angles", () => {
      const config = { mass: 2, staticFriction: 2.0, gravity: 9.81 };
      const validation = validateGenericExperimentConfig("critical_angle", config);
      expect(validation.valid).toBe(true);
      const results = calculateAnalyticalResults("critical_angle", config);
      const criticalAngle = results.find((r) => r.id === "critical_angle")?.value;
      expect(criticalAngle).toBeCloseTo(Math.atan(2.0) * 180 / Math.PI, 8);
      expect(Number.isFinite(criticalAngle)).toBe(true);
    });

    it("rejects invalid negative friction and out-of-range values", () => {
      expect(validateGenericExperimentConfig("critical_angle", { mass: 2, staticFriction: -0.1, gravity: 9.81 }).valid).toBe(false);
      expect(validateGenericExperimentConfig("critical_angle", { mass: 2, staticFriction: 2.5, gravity: 9.81 }).valid).toBe(false);
      expect(validateGenericExperimentConfig("critical_angle", { mass: 2, staticFriction: Number.NaN, gravity: 9.81 }).valid).toBe(false);
      expect(validateGenericExperimentConfig("critical_angle", { mass: 2, staticFriction: Number.POSITIVE_INFINITY, gravity: 9.81 }).valid).toBe(false);
    });
  });
});
