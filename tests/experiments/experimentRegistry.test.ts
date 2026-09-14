import { describe, expect, it } from "vitest";
import * as registryModule from "../../src/modules/experiments/experimentRegistry";
import {
  EXPERIMENT_CATEGORIES,
  EXPERIMENT_REGISTRY,
  getExperimentDefinition,
  getExperimentsByCategory,
  type ExperimentDefinition,
} from "../../src/modules/experiments/experimentRegistry";

describe("Experiment Registry metadata & architecture", () => {
  it("contains exactly 25 planned experiments", () => {
    expect(EXPERIMENT_REGISTRY.length).toBe(25);
  });

  it("defines 7 distinct categories matching EXPERIMENT_CATEGORIES", () => {
    expect(EXPERIMENT_CATEGORIES.length).toBe(7);
    const totalFromCategories = EXPERIMENT_CATEGORIES.reduce(
      (sum, cat) => sum + cat.count,
      0
    );
    expect(totalFromCategories).toBe(25);
  });

  it("configures Projectile Motion / Horizontal Projectile as the connected experiment", () => {
    const proj = getExperimentDefinition("horizontal_projectile");
    expect(proj).toBeDefined();
    expect(proj?.id).toBe("horizontal_projectile");
    expect(proj?.status).toBe("connected");
    expect(proj?.available).toBe(true);
    expect(proj?.simulator.type).toBe("projectile_motion");
    expect(proj?.simulator.available).toBe(true);
  });

  it("resolves projectile_motion simulator ID alias to horizontal_projectile definition", () => {
    const projBySimulatorId = getExperimentDefinition("projectile_motion");
    expect(projBySimulatorId).toBeDefined();
    expect(projBySimulatorId?.id).toBe("horizontal_projectile");
    expect(projBySimulatorId?.simulator.type).toBe("projectile_motion");
  });

  it("ensures all 25 experiments have complete strongly typed metadata", () => {
    EXPERIMENT_REGISTRY.forEach((exp: ExperimentDefinition) => {
      expect(exp.id).toBeTruthy();
      expect(exp.name).toBeTruthy();
      expect(exp.description).toBeTruthy();
      expect(exp.category).toBeTruthy();
      expect(exp.categoryName).toBeTruthy();
      expect(exp.order).toBeGreaterThan(0);
      expect(exp.status).toMatch(/^(connected|ui_ready|coming_soon)$/);
      expect(exp.difficulty).toMatch(/^(beginner|intermediate|advanced)$/);
      expect(exp.estimatedTime).toBeTruthy();
      expect(exp.theory.length).toBeGreaterThan(10);
      expect(exp.objectives.length).toBeGreaterThanOrEqual(2);
      expect(exp.howItWorks.length).toBeGreaterThan(10);
      expect(exp.keyVariables.length).toBeGreaterThanOrEqual(1);
      expect(exp.realWorldApplications.length).toBeGreaterThanOrEqual(1);
      expect(exp.preview.type).toBeTruthy();
      expect(exp.preview.description).toBeTruthy();
      expect(typeof exp.preview.enabled).toBe("boolean");
      expect(exp.simulator.type).toBeTruthy();
      expect(typeof exp.simulator.available).toBe("boolean");

      // Verify keyVariables internal structure
      exp.keyVariables.forEach((variable) => {
        expect(variable.name).toBeTruthy();
        expect(variable.description).toBeTruthy();
      });
    });
  });

  it("correctly filters and orders experiments by category", () => {
    const kinematics = getExperimentsByCategory("kinematics");
    expect(kinematics.length).toBe(4);
    expect(kinematics[0].id).toBe("horizontal_projectile");
    expect(kinematics[1].id).toBe("angled_projectile");
    expect(kinematics[2].id).toBe("vertical_throw");
    expect(kinematics[3].id).toBe("elevated_projectile");

    // Verify ordering is strictly ascending
    for (let i = 0; i < kinematics.length - 1; i++) {
      expect(kinematics[i].order).toBeLessThan(kinematics[i + 1].order);
    }
  });

  it("does not contain any physics calculation functions (M1 boundary enforcement)", () => {
    const exportedFunctions = Object.keys(registryModule).filter(
      (key) => typeof (registryModule as Record<string, unknown>)[key] === "function"
    );

    // Only getExperimentDefinition and getExperimentsByCategory should be functions
    expect(exportedFunctions).toEqual([
      "getExperimentDefinition",
      "getExperimentsByCategory",
    ]);
  });
});
