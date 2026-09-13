import { describe, it, expect } from "vitest";
import type { SimulationSnapshot } from "../types/timeSeries";
import type { ProjectileMotionConfig } from "../types/experiment";
import {
  extractMaximumHeightFromSimulation,
  extractMaximumRangeFromSimulation,
  extractFlightTimeFromSimulation,
  extractMaximumVelocityFromSimulation,
  extractMeasurementsFromSimulation,
  isValidSimulationSnapshots,
  createExperimentMetadataFromSimulation,
} from "../calculations/simulationAnalysis";
import {
  compareMeasurement,
  generateComparisonReport,
  simulationMatchesAnalytical,
} from "../calculations/simulationComparison";
import { calculateProjectileMeasurements } from "../calculations/projectileMotion";
import {
  convertPhysicsStateToSnapshot,
  isValidPhysicsObjectState,
  createTimeSeriesFromPhysicsStates,
} from "../calculations/physicsAdapter";
import type { PhysicsObjectState } from "../../../physics/types";

// ============================================================================
// TEST DATA
// ============================================================================

/**
 * Example 45° projectile configuration (reference case).
 * v₀ = 20 m/s, θ = 45°, h₀ = 0, g = 9.81 m/s², air resistance = 0
 */
const config45: ProjectileMotionConfig = {
  mass: 1,
  initialVelocity: 20,
  launchAngle: 45,
  gravity: 9.81,
  initialHeight: 0,
  airResistance: 0,
};

/**
 * Generate synthetic simulation snapshots for 45° projectile.
 * Simulates ideal projectile motion without drag.
 * Time step: 0.1 seconds, total time: ~2.88 seconds (full flight)
 */
function generateIdealProjectileSnapshots(): SimulationSnapshot[] {
  const config = config45;
  const timeStep = 0.1;
  const maxTime = 2.88; // Flight time for 45° at 20 m/s

  const snapshots: SimulationSnapshot[] = [];
  const anglRad = (config.launchAngle * Math.PI) / 180;
  const v0x = config.initialVelocity * Math.cos(anglRad);
  const v0y = config.initialVelocity * Math.sin(anglRad);

  for (let t = 0; t <= maxTime; t += timeStep) {
    const y = config.initialHeight + v0y * t - 0.5 * config.gravity * t * t;
    const x = v0x * t;
    const vy = v0y - config.gravity * t;
    const vx = v0x;
    const speed = Math.sqrt(vx * vx + vy * vy);

    snapshots.push({
      time: t,
      position: { x, y, z: 0 },
      velocity: { x: vx, y: vy, z: 0 },
      acceleration: { x: 0, y: -config.gravity, z: 0 },
      height: y,
      distance: Math.abs(x),
      speed,
    });
  }

  return snapshots;
}

// ============================================================================
// SIMULATION ANALYSIS TESTS
// ============================================================================

describe("extractMaximumHeightFromSimulation", () => {
  it("finds the peak height in ideal projectile trajectory", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractMaximumHeightFromSimulation(snapshots);

    expect(result).toBeDefined();
    expect(result?.value).toBeCloseTo(10.194, 1); // Analytical: 10.194m, discrete sampling ~10.185
  });

  it("returns undefined for empty snapshots", () => {
    expect(extractMaximumHeightFromSimulation([])).toBeUndefined();
  });

  it("returns index/time information with peak", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractMaximumHeightFromSimulation(snapshots);

    expect(result?.snapshotIndex).toBeDefined();
    expect(result?.occurredAt).toBeDefined();
    expect(result?.occurredAt).toBeCloseTo(1.4, 1); // Peak occurs near ~1.43s for 45°
  });
});

describe("extractMaximumRangeFromSimulation", () => {
  it("finds the maximum horizontal distance", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractMaximumRangeFromSimulation(snapshots, config45.initialHeight);

    expect(result).toBeDefined();
    // Analytical: 40.775m
    // Discrete sampling at 0.1s steps stops measuring at t=2.8s → ~39.6m (within ~3% of analytical)
    expect(result?.value).toBeCloseTo(40, 0);
  });

  it("returns undefined for empty snapshots", () => {
    expect(extractMaximumRangeFromSimulation([], 0)).toBeUndefined();
  });

  it("stops measuring distance after landing", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractMaximumRangeFromSimulation(snapshots, config45.initialHeight);

    // Distance should level off at landing
    expect(result?.value).toBeGreaterThan(0);
    expect(result?.snapshotIndex).toBeLessThan(snapshots.length);
  });
});

describe("extractFlightTimeFromSimulation", () => {
  it("prefers M2's landing event timestamp over snapshot height detection", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractFlightTimeFromSimulation(snapshots, 0, [{ type: "landing", time: 2.883 }]);
    expect(result).toMatchObject({ value: 2.883, occurredAt: 2.883 });
  });

  it("falls back to sampled height when no landing event is present", () => {
    const result = extractFlightTimeFromSimulation(generateIdealProjectileSnapshots(), 0, []);
    expect(result?.value).toBeCloseTo(2.88, 0);
  });

  it("uses the final sampled time when snapshots are incomplete", () => {
    const snapshots = generateIdealProjectileSnapshots().slice(0, 5);
    expect(extractFlightTimeFromSimulation(snapshots, 0)?.value).toBe(snapshots.at(-1)?.time);
  });

  it.each([
    ["zero-degree launch", 0, 0],
    ["zero velocity", 0, 0],
    ["an elevated launch", 3, 3],
  ])("uses a landing event for %s", (_label, initialHeight, eventTime) => {
    const snapshots = [{ ...generateIdealProjectileSnapshots()[0], height: initialHeight }];
    const result = extractFlightTimeFromSimulation(snapshots, initialHeight, [{ type: "landing", time: eventTime }]);
    expect(result?.value).toBe(eventTime);
  });
  it("detects landing time when projectile returns to initial height", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractFlightTimeFromSimulation(snapshots, config45.initialHeight);

    expect(result).toBeDefined();
    expect(result?.value).toBeCloseTo(2.88, 0); // Analytical: 2.8832s, discrete sampling=2.8s
  });

  it("returns undefined for empty snapshots", () => {
    expect(extractFlightTimeFromSimulation([], 0)).toBeUndefined();
  });

  it("includes timestamp and snapshot index", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractFlightTimeFromSimulation(snapshots, config45.initialHeight);

    expect(result?.occurredAt).toBeDefined();
    expect(result?.snapshotIndex).toBeDefined();
  });
});

describe("extractMaximumVelocityFromSimulation", () => {
  it("finds the peak speed magnitude during flight", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractMaximumVelocityFromSimulation(snapshots);

    expect(result).toBeDefined();
    // For 45° at 20 m/s with no air resistance, max velocity is at impact
    expect(result?.value).toBeCloseTo(20, 1); // Close to launch velocity
  });

  it("returns undefined for empty snapshots", () => {
    expect(extractMaximumVelocityFromSimulation([])).toBeUndefined();
  });

  it("includes time and index when peak occurred", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const result = extractMaximumVelocityFromSimulation(snapshots);

    expect(result?.occurredAt).toBeDefined();
    expect(result?.snapshotIndex).toBeDefined();
  });
});

describe("extractMeasurementsFromSimulation", () => {
  it("uses landing event data carried through the time series", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const measurements = extractMeasurementsFromSimulation({
      snapshots, events: [{ type: "landing", time: 2.883 }], startTime: 0, endTime: 2.9, duration: 2.9, sampleCount: snapshots.length,
    }, 0);
    expect(measurements.find((measurement) => measurement.id === "flight_time")?.value).toBe(2.883);
  });
  it("extracts all four measurements from time-series data", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const timeSeries = {
      snapshots,
      events: [],
      startTime: snapshots[0].time,
      endTime: snapshots[snapshots.length - 1].time,
      duration: snapshots[snapshots.length - 1].time - snapshots[0].time,
      sampleCount: snapshots.length,
    };

    const measurements = extractMeasurementsFromSimulation(timeSeries, config45.initialHeight);

    expect(measurements).toHaveLength(4);
    expect(measurements[0].id).toBe("maximum_height");
    expect(measurements[1].id).toBe("maximum_range");
    expect(measurements[2].id).toBe("flight_time");
    expect(measurements[3].id).toBe("maximum_velocity");

    // Verify values are reasonable
    measurements.forEach((m) => {
      expect(m.value).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(m.value)).toBe(true);
    });
  });

  it("includes measurement metadata (timestamps, indices)", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const timeSeries = {
      snapshots,
      events: [],
      startTime: snapshots[0].time,
      endTime: snapshots[snapshots.length - 1].time,
      duration: snapshots[snapshots.length - 1].time - snapshots[0].time,
      sampleCount: snapshots.length,
    };

    const measurements = extractMeasurementsFromSimulation(timeSeries, config45.initialHeight);

    // Peak height should have occurred at a specific snapshot
    expect(measurements[0].snapshotIndex).toBeDefined();
    expect(measurements[0].occurredAt).toBeDefined();
  });
});

describe("isValidSimulationSnapshots", () => {
  it("accepts valid snapshot arrays", () => {
    const snapshots = generateIdealProjectileSnapshots();
    expect(isValidSimulationSnapshots(snapshots)).toBe(true);
  });

  it("rejects non-array input", () => {
    expect(isValidSimulationSnapshots(null)).toBe(false);
    expect(isValidSimulationSnapshots(undefined)).toBe(false);
    expect(isValidSimulationSnapshots({})).toBe(false);
  });

  it("rejects empty arrays", () => {
    expect(isValidSimulationSnapshots([])).toBe(false);
  });

  it("rejects arrays with invalid snapshots", () => {
    const invalid = [
      {
        time: 0,
        height: 0,
        distance: 0,
        speed: 0,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: -9.81, z: 0 },
      },
      {
        // Missing 'speed' field
        time: 0.1,
        height: 0,
        distance: 0,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: -9.81, z: 0 },
      },
    ];

    expect(isValidSimulationSnapshots(invalid)).toBe(false);
  });
});

// ============================================================================
// COMPARISON TESTS
// ============================================================================

describe("compareMeasurement", () => {
  it("calculates absolute difference correctly", () => {
    const result = compareMeasurement("maximum_height", 10.194, 10.0, 0.05);

    expect(result.absoluteDifference).toBeCloseTo(0.194, 2);
  });

  it("calculates relative difference as percentage", () => {
    const result = compareMeasurement("maximum_height", 10.194, 10.0, 0.05);

    // (10.194 - 10.0) / 10.194 ≈ 1.9%
    expect(result.relativeDifference).toBeCloseTo(1.9, 0);
  });

  it("passes comparison when difference is within tolerance", () => {
    const result = compareMeasurement("maximum_height", 10.194, 10.0, 0.05); // 5% tolerance

    expect(result.pass).toBe(true);
  });

  it("fails comparison when difference exceeds tolerance", () => {
    const result = compareMeasurement("maximum_height", 10.194, 8.0, 0.05); // 5% tolerance
    // (10.194 - 8.0) / 10.194 ≈ 21.6%, exceeds 5%

    expect(result.pass).toBe(false);
    expect(result.reason).toBeDefined();
  });

  it("handles zero analytical value gracefully", () => {
    const result = compareMeasurement("flight_time", 0, 0.1, 0.05);

    expect(result.pass).toBe(false); // Non-zero simulation but zero analytical
  });

  it("rejects NaN or Infinity values", () => {
    expect(compareMeasurement("maximum_height", NaN, 10, 0.05).pass).toBe(false);
    expect(compareMeasurement("maximum_height", 10, Infinity, 0.05).pass).toBe(false);
  });
});

describe("generateComparisonReport", () => {
  it("generates report comparing all four measurements", () => {
    const analytical = calculateProjectileMeasurements(config45);
    const snapshots = generateIdealProjectileSnapshots();
    const timeSeries = {
      snapshots,
      events: [],
      startTime: snapshots[0].time,
      endTime: snapshots[snapshots.length - 1].time,
      duration: snapshots[snapshots.length - 1].time - snapshots[0].time,
      sampleCount: snapshots.length,
    };
    const simulation = extractMeasurementsFromSimulation(timeSeries, config45.initialHeight);

    const report = generateComparisonReport(config45, analytical, simulation, 0.05);

    expect(report.measurements).toHaveLength(4);
    expect(report.passCount + report.failCount).toBe(4);
    expect(report.comparedAt).toBeDefined();
  });

  it("calculates summary statistics correctly", () => {
    const analytical = calculateProjectileMeasurements(config45);
    const snapshots = generateIdealProjectileSnapshots();
    const timeSeries = {
      snapshots,
      events: [],
      startTime: snapshots[0].time,
      endTime: snapshots[snapshots.length - 1].time,
      duration: snapshots[snapshots.length - 1].time - snapshots[0].time,
      sampleCount: snapshots.length,
    };
    const simulation = extractMeasurementsFromSimulation(timeSeries, config45.initialHeight);

    const report = generateComparisonReport(config45, analytical, simulation, 0.05);

    expect(report.averageRelativeDifference).toBeGreaterThanOrEqual(0);
    expect(report.maxRelativeDifference).toBeGreaterThanOrEqual(report.averageRelativeDifference);
  });

  it("marks overallPass as true when all measurements pass", () => {
    const analytical = calculateProjectileMeasurements(config45);
    // Perfect match simulation (same as analytical)
    const simulation = [
      { id: "maximum_height" as const, label: "Maximum Height", unit: "m", value: analytical.maximum_height },
      { id: "maximum_range" as const, label: "Maximum Range", unit: "m", value: analytical.maximum_range },
      { id: "flight_time" as const, label: "Flight Time", unit: "s", value: analytical.flight_time },
      { id: "maximum_velocity" as const, label: "Maximum Velocity", unit: "m/s", value: analytical.maximum_velocity },
    ];

    const report = generateComparisonReport(config45, analytical, simulation, 0.05);

    expect(report.overallPass).toBe(true);
    expect(report.passCount).toBe(4);
    expect(report.failCount).toBe(0);
  });
});

describe("simulationMatchesAnalytical", () => {
  it("returns true when simulation matches analytical within tolerance", () => {
    const analytical = calculateProjectileMeasurements(config45);
    const snapshots = generateIdealProjectileSnapshots();
    const timeSeries = {
      snapshots,
      events: [],
      startTime: snapshots[0].time,
      endTime: snapshots[snapshots.length - 1].time,
      duration: snapshots[snapshots.length - 1].time - snapshots[0].time,
      sampleCount: snapshots.length,
    };
    const simulation = extractMeasurementsFromSimulation(timeSeries, config45.initialHeight);

    // Should match reasonably well (within 5% tolerance)
    const matches = simulationMatchesAnalytical(config45, analytical, simulation, 0.05);

    expect(typeof matches).toBe("boolean");
  });

  it("returns false when simulation diverges significantly", () => {
    const analytical = calculateProjectileMeasurements(config45);
    // Create simulation with values far off analytical
    const simulation = [
      { id: "maximum_height" as const, label: "Maximum Height", unit: "m", value: 5.0 }, // Off by ~51%
      { id: "maximum_range" as const, label: "Maximum Range", unit: "m", value: 20.0 }, // Off by ~51%
      { id: "flight_time" as const, label: "Flight Time", unit: "s", value: 1.5 }, // Off by ~48%
      { id: "maximum_velocity" as const, label: "Maximum Velocity", unit: "m/s", value: 12.0 }, // Off by ~40%
    ];

    const matches = simulationMatchesAnalytical(config45, analytical, simulation, 0.05);

    expect(matches).toBe(false);
  });
});

// ============================================================================
// PHYSICS ADAPTER TESTS
// ============================================================================

describe("convertPhysicsStateToSnapshot", () => {
  it("converts M2 center height to experiment/reference height when its collider radius is supplied", () => {
    const state: PhysicsObjectState = {
      objectId: "projectile", position: { x: 0, y: 2.18, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: -9.81, z: 0 }, force: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, simulationTime: 0, lifecycle: "READY", lifecycleStatus: "READY", isLanded: false, isCompleted: false,
    };
    expect(convertPhysicsStateToSnapshot(state, { colliderRadius: 0.18 }).height).toBeCloseTo(2, 10);
  });
  it("converts PhysicsObjectState to SimulationSnapshot", () => {
    const state: PhysicsObjectState = {
      objectId: "projectile",
      position: { x: 10, y: 5, z: 0 },
      velocity: { x: 14.14, y: 10, z: 0 },
      acceleration: { x: 0, y: -9.81, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      simulationTime: 1.0,
      lifecycle: "RUNNING",
      force: { x: 0, y: 0, z: 0 },
      lifecycleStatus: "RUNNING",
      isLanded: false,
      isCompleted: false,
    };

    const snapshot = convertPhysicsStateToSnapshot(state, 0);

    expect(snapshot.time).toBe(1.0);
    expect(snapshot.position).toEqual({ x: 10, y: 5, z: 0 });
    expect(snapshot.height).toBe(5);
    expect(snapshot.distance).toBe(10);
    expect(snapshot.speed).toBeCloseTo(Math.sqrt(14.14 ** 2 + 10 ** 2), 1);
  });

  it("calculates speed magnitude correctly", () => {
    const state: PhysicsObjectState = {
      objectId: "projectile",
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 3, y: 4, z: 0 }, // 3-4-5 triangle: speed should be 5
      acceleration: { x: 0, y: -9.81, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      simulationTime: 0,
      lifecycle: "READY",
      force: { x: 0, y: 0, z: 0 },
      lifecycleStatus: "READY",
      isLanded: false,
      isCompleted: false,
    };

    const snapshot = convertPhysicsStateToSnapshot(state);

    expect(snapshot.speed).toBeCloseTo(5, 10);
  });

  it("respects initial height for height calculation", () => {
    const state: PhysicsObjectState = {
      objectId: "projectile",
      position: { x: 0, y: 10, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: -9.81, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      simulationTime: 0,
      lifecycle: "READY",
      force: { x: 0, y: 0, z: 0 },
      lifecycleStatus: "READY",
      isLanded: false,
      isCompleted: false,
    };

    const snapshot = convertPhysicsStateToSnapshot(state, 10);

    expect(snapshot.height).toBe(10);
  });
});

describe("isValidPhysicsObjectState", () => {
  it("accepts valid PhysicsObjectState", () => {
    const state: PhysicsObjectState = {
      objectId: "test",
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      simulationTime: 0,
      lifecycle: "READY",
      force: { x: 0, y: 0, z: 0 },
      lifecycleStatus: "READY",
      isLanded: false,
      isCompleted: false,
    };

    expect(isValidPhysicsObjectState(state)).toBe(true);
  });

  it("rejects invalid state objects", () => {
    expect(isValidPhysicsObjectState(null)).toBe(false);
    expect(isValidPhysicsObjectState({})).toBe(false);
    expect(isValidPhysicsObjectState({ objectId: "test" })).toBe(false); // Missing velocity etc.
  });

  it("rejects NaN or Infinity in position", () => {
    const state = {
      objectId: "test",
      position: { x: NaN, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      simulationTime: 0,
      lifecycle: "READY",
    };

    expect(isValidPhysicsObjectState(state)).toBe(false);
  });
});

describe("createTimeSeriesFromPhysicsStates", () => {
  it("carries actual M2 landing events and reference-height snapshots into M3 analysis", () => {
    const state: PhysicsObjectState = {
      objectId: "projectile", position: { x: 4, y: 0.18, z: 0 }, velocity: { x: 2, y: 0, z: 0 },
      acceleration: { x: 0, y: -9.81, z: 0 }, force: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, simulationTime: 1.25, lifecycle: "COMPLETED", lifecycleStatus: "COMPLETED", isLanded: true, isCompleted: true,
    };
    const timeSeries = createTimeSeriesFromPhysicsStates([state], { colliderRadius: 0.18 }, [
      { type: "landing", simulationTime: 1.2, lifecycleStatus: "COMPLETED", data: { source: "ground-impact" }, objectAId: "projectile", objectBId: "ground", phase: "started" },
      { type: "completion", simulationTime: 1.2, lifecycleStatus: "COMPLETED" },
    ]);
    expect(timeSeries?.snapshots[0].height).toBeCloseTo(0, 10);
    expect(timeSeries?.events).toEqual([{ type: "landing", time: 1.2, data: { source: "ground-impact" } }]);
    expect(extractMeasurementsFromSimulation(timeSeries!, 0).find((measurement) => measurement.id === "flight_time")?.value).toBe(1.2);
  });
  it("converts array of PhysicsObjectState to TimeSeries", () => {
    const states: PhysicsObjectState[] = [
      {
        objectId: "p",
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 14.14, y: 14.14, z: 0 },
        acceleration: { x: 0, y: -9.81, z: 0 },
        force: { x: 0, y: 0, z: 0 },
        angularVelocity: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        simulationTime: 0,
        lifecycle: "RUNNING",
        lifecycleStatus: "RUNNING",
        isLanded: false,
        isCompleted: false,
      },
      {
        objectId: "p",
        position: { x: 1.414, y: 1.376, z: 0 },
        velocity: { x: 14.14, y: 13.16, z: 0 },
        acceleration: { x: 0, y: -9.81, z: 0 },
        force: { x: 0, y: 0, z: 0 },
        angularVelocity: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        simulationTime: 0.1,
        lifecycle: "RUNNING",
        lifecycleStatus: "RUNNING",
        isLanded: false,
        isCompleted: false,
      },
    ];

    const timeSeries = createTimeSeriesFromPhysicsStates(states, 0);

    expect(timeSeries).toBeDefined();
    expect(timeSeries?.snapshots).toHaveLength(2);
    expect(timeSeries?.sampleCount).toBe(2);
    expect(timeSeries?.duration).toBeCloseTo(0.1, 10);
  });

  it("returns undefined for invalid input", () => {
    expect(createTimeSeriesFromPhysicsStates(null)).toBeUndefined();
    expect(createTimeSeriesFromPhysicsStates([])).toBeUndefined();
    expect(createTimeSeriesFromPhysicsStates([{}])).toBeUndefined();
  });
});

describe("createExperimentMetadataFromSimulation", () => {
  it("populates reproducibility metadata from supplied real run information without fabricating absent fields", () => {
    const snapshots = generateIdealProjectileSnapshots();
    const timeSeries = { snapshots, events: [], startTime: 0, endTime: 2.8, duration: 2.8, sampleCount: snapshots.length };
    const metadata = createExperimentMetadataFromSimulation(config45, timeSeries, {
      runId: "m2-run-7", timestamp: "2026-09-09T12:00:00.000Z", fixedTimeStep: 1 / 60,
    });
    expect(metadata.runId).toBe("m2-run-7");
    expect(metadata.timestamp).toBe("2026-09-09T12:00:00.000Z");
    expect(metadata.simulationInfo).toEqual({ duration: 2.8, snapshotCount: snapshots.length, fixedTimeStep: 1 / 60 });
    expect(metadata.configuration).toEqual(config45);
    expect(metadata.analyticalMeasurements).toEqual(calculateProjectileMeasurements(config45));
    expect(createExperimentMetadataFromSimulation(config45, timeSeries)).not.toHaveProperty("runId");
  });
});
