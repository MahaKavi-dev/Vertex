import { describe, it, expect } from "vitest";
import { EXPERIMENT_REGISTRY, getExperimentDefinition, getExperimentsByCategory } from "../../experiments/experimentRegistry";
import { getDefaultConfigForExperiment } from "../../experiments/experimentConfigSchemas";
import { validateGenericExperimentConfig } from "../validation/genericValidator";
import { calculateAnalyticalResults, compareAnalyticalWithSimulation } from "../calculations/analyticalEngine";
import { extractGenericMeasurementsFromSimulation } from "../calculations/simulationAnalysis";
import type { TimeSeries } from "../types/timeSeries";
import { useUIStore } from "../../../stores/uiStore";

describe("All 25 Physics Experiments Integration Test Suite", () => {

  describe("1. Registry & Registration", () => {
    it("should have exactly 25 experiments registered in EXPERIMENT_REGISTRY", () => {
      expect(EXPERIMENT_REGISTRY.length).toBe(25);
    });

    it("should expose the correct registry status and availability for every experiment", () => {
      EXPERIMENT_REGISTRY.forEach((exp) => {
        if (exp.status === "connected") {
          expect(exp.available).toBe(true);
        } else {
          expect(exp.available).toBe(false);
        }
      });
    });

    it("should lookup every experiment definition by ID", () => {
      EXPERIMENT_REGISTRY.forEach((exp) => {
        const found = getExperimentDefinition(exp.id);
        expect(found).toBeDefined();
        expect(found?.name).toBe(exp.name);
      });
    });

    it("should correctly group experiments into 7 categories", () => {
      const kinematics = getExperimentsByCategory("kinematics");
      expect(kinematics.length).toBe(4);

      const dynamics = getExperimentsByCategory("dynamics");
      expect(dynamics.length).toBe(4);

      const incline = getExperimentsByCategory("inclined_plane");
      expect(incline.length).toBe(3);

      const workEnergy = getExperimentsByCategory("work_energy_power");
      expect(workEnergy.length).toBe(3);

      const momentum = getExperimentsByCategory("momentum_collisions");
      expect(momentum.length).toBe(3);

      const rotational = getExperimentsByCategory("circular_rotational");
      expect(rotational.length).toBe(4);

      const waves = getExperimentsByCategory("oscillations_waves");
      expect(waves.length).toBe(4);
    });
  });

  describe("2. Configuration Schemas & Default Configs", () => {
    it("should provide valid default configuration for all 25 experiments", () => {
      EXPERIMENT_REGISTRY.forEach((exp) => {
        const config = getDefaultConfigForExperiment(exp.id);
        expect(config).toBeDefined();
        expect(Object.keys(config).length).toBeGreaterThan(0);
      });
    });

    it("should validate all default configurations successfully", () => {
      EXPERIMENT_REGISTRY.forEach((exp) => {
        const config = getDefaultConfigForExperiment(exp.id);
        const validation = validateGenericExperimentConfig(exp.id, config);
        expect(validation.valid).toBe(true);
        expect(validation.errors.length).toBe(0);
      });
    });

    it("should detect invalid configuration parameters", () => {
      const invalidMassValidation = validateGenericExperimentConfig("horizontal_projectile", { mass: -5 });
      expect(invalidMassValidation.valid).toBe(false);
      expect(invalidMassValidation.errors.length).toBeGreaterThan(0);

      const nonObjectValidation = validateGenericExperimentConfig("angled_projectile", null);
      expect(nonObjectValidation.valid).toBe(false);
    });
  });

  describe("3. Analytical Physics Engine", () => {
    it("should calculate valid analytical measurements for all 25 experiments", () => {
      EXPERIMENT_REGISTRY.forEach((exp) => {
        const config = getDefaultConfigForExperiment(exp.id);
        const analytical = calculateAnalyticalResults(exp.id, config);
        expect(analytical.length).toBeGreaterThan(0);
        analytical.forEach((m) => {
          expect(m.id).toBeDefined();
          expect(m.label).toBeDefined();
          expect(Number.isFinite(m.value)).toBe(true);
          expect(m.unit).toBeDefined();
        });
      });
    });

    it("should compute accurate analytical values for projectile motion variants", () => {
      const config = { mass: 2, initialVelocity: 20, launchAngle: 45, gravity: 9.81, initialHeight: 0, airResistance: 0 };
      const res = calculateAnalyticalResults("angled_projectile", config);

      const height = res.find((r) => r.id === "maximum_height")?.value;
      const range = res.find((r) => r.id === "maximum_range")?.value;
      const time = res.find((r) => r.id === "flight_time")?.value;

      // v0y = 20 * sin(45 deg) = 14.142
      // hMax = (14.142)^2 / (2 * 9.81) ≈ 10.19m
      expect(height).toBeCloseTo(10.193, 2);
      expect(time).toBeCloseTo(2.883, 2);
      expect(range).toBeCloseTo(40.774, 2);
    });

    it("should compute accurate analytical values for pendulum period", () => {
      const config = { length: 2, mass: 1, initialAngle: 15, gravity: 9.81 };
      const res = calculateAnalyticalResults("simple_pendulum", config);
      const period = res.find((r) => r.id === "period")?.value;

      // T = 2 * pi * sqrt(2 / 9.81) ≈ 2.838s
      expect(period).toBeCloseTo(2.838, 2);
    });

    it("should classify critical-angle motion from the configured incline angle", () => {
      const below = calculateAnalyticalResults("critical_angle", { mass: 2, staticFriction: 0.5, angle: 20, gravity: 9.81 });
      const above = calculateAnalyticalResults("critical_angle", { mass: 2, staticFriction: 0.5, angle: 30, gravity: 9.81 });

      expect(below.find((r) => r.id === "critical_angle")?.value).toBeCloseTo(26.565, 2);
      expect(below.find((r) => r.id === "sliding_state")?.value).toBe(0);
      expect(above.find((r) => r.id === "sliding_state")?.value).toBe(1);
    });

    it("should preserve configured wave frequency and wavelength while deriving wave speed", () => {
      const res = calculateAnalyticalResults("wave_motion", {
        frequency: 2, amplitude: 0.5, wavelength: 4, tension: 100, linearDensity: 0.05,
      });
      expect(res.find((r) => r.id === "frequency")?.value).toBe(2);
      expect(res.find((r) => r.id === "wavelength")?.value).toBe(4);
      expect(res.find((r) => r.id === "wave_speed")?.value).toBeCloseTo(Math.sqrt(2000), 5);
    });
  });

  describe("4. Time-Series Measurement Pipeline & Comparison", () => {
    it("should extract generic measurements from simulation time-series data", () => {
      const config = { mass: 2, initialVelocity: 20, launchAngle: 45, gravity: 9.81, initialHeight: 0, airResistance: 0 };

      const dummyTimeSeries: TimeSeries = {
        snapshots: [
          { time: 0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 14.14, y: 14.14, z: 0 }, acceleration: { x: 0, y: -9.81, z: 0 }, height: 0, distance: 0, speed: 20 },
          { time: 1.44, position: { x: 20.38, y: 10.19, z: 0 }, velocity: { x: 14.14, y: 0, z: 0 }, acceleration: { x: 0, y: -9.81, z: 0 }, height: 10.19, distance: 20.38, speed: 14.14 },
          { time: 2.88, position: { x: 40.77, y: 0, z: 0 }, velocity: { x: 14.14, y: -14.14, z: 0 }, acceleration: { x: 0, y: -9.81, z: 0 }, height: 0, distance: 40.77, speed: 20 },
        ],
        events: [{ type: "landing", time: 2.88 }],
        startTime: 0,
        endTime: 2.88,
        duration: 2.88,
        sampleCount: 3,
      };

      const simResults = extractGenericMeasurementsFromSimulation("angled_projectile", dummyTimeSeries, config);
      expect(simResults.length).toBe(4);

      const hSim = simResults.find((r) => r.id === "maximum_height")?.value;
      expect(hSim).toBeCloseTo(10.19, 1);

      const analytical = calculateAnalyticalResults("angled_projectile", config);
      const comparison = compareAnalyticalWithSimulation(analytical, simResults, 0.05);

      expect(comparison.overallPass).toBe(true);
      expect(comparison.measurements.length).toBe(4);
    });
  });

  describe("5. M1 UI Store Integration", () => {
    it("should update selected experiment and generic config when changed in uiStore", () => {
      const store = useUIStore.getState();
      store.setSelectedExperiment("simple_pendulum");

      const nextState = useUIStore.getState();
      expect(nextState.selectedExperiment).toBe("simple_pendulum");
      expect(nextState.genericConfig.length).toBe(2);
      expect(nextState.genericConfig.gravity).toBe(9.81);
    });
  });

});
