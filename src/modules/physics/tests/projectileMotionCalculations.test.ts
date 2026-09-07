import { describe, expect, it } from "vitest";
import { projectileMotionExampleConfig } from "../experiments/projectileMotion";
import {
  calculateFlightTime,
  calculateHorizontalRange,
  calculateMaximumHeight,
  calculateMaximumVelocity,
  calculateProjectileMeasurements,
  calculateMeasurementsForConfig,
} from "../calculations/projectileMotion";

describe("projectile motion calculations", () => {
  it("calculates physically sensible 45 degree vacuum measurements", () => {
    const measurements = calculateProjectileMeasurements(projectileMotionExampleConfig);

    expect(calculateFlightTime(projectileMotionExampleConfig)).toBeCloseTo(2.8832, 3);
    expect(calculateMaximumHeight(projectileMotionExampleConfig)).toBeCloseTo(10.194, 3);
    expect(calculateHorizontalRange(projectileMotionExampleConfig)).toBeCloseTo(40.775, 3);
    expect(calculateMaximumVelocity(projectileMotionExampleConfig)).toBeCloseTo(20, 10);
    expect(measurements.maximum_range).toBeGreaterThan(0);
    expect(measurements.maximum_height).toBeGreaterThan(projectileMotionExampleConfig.initialHeight);
  });

  it("accounts for a non-zero launch height", () => {
    const config = { ...projectileMotionExampleConfig, initialHeight: 10 };

    expect(calculateFlightTime(config)).toBeCloseTo(3.4706, 3);
    expect(calculateMaximumHeight(config)).toBeCloseTo(20.194, 3);
    expect(calculateMaximumVelocity(config)).toBeCloseTo(24.4172, 3);
  });

  it.each([
    ["zero angle", { launchAngle: 0 }, 0, 20],
    ["vertical angle", { launchAngle: 90 }, 20.387, 20],
    ["low gravity", { gravity: 1 }, 100, 20],
  ])("handles the %s boundary", (_name, changes, expectedHeight, expectedVelocity) => {
    const config = { ...projectileMotionExampleConfig, ...changes };

    expect(calculateMaximumHeight(config)).toBeCloseTo(expectedHeight, 2);
    expect(calculateMaximumVelocity(config)).toBeCloseTo(expectedVelocity, 10);
    expect(calculateFlightTime(config)).toBeGreaterThanOrEqual(0);
    expect(calculateHorizontalRange(config)).toBeGreaterThanOrEqual(0);
  });

  it("does not expose measurements for invalid configuration data", () => {
    expect(calculateMeasurementsForConfig({ ...projectileMotionExampleConfig, mass: 0 })).toBeUndefined();
  });
});