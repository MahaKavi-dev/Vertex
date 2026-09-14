import { describe, expect, it } from "vitest";
import {
  getExperimentDefinition,
  EXPERIMENT_REGISTRY,
} from "../../src/modules/experiments/experimentRegistry";

describe("ExperimentDetail Data & Integration Contract", () => {
  it("resolves horizontal_projectile definition for connected experiment route", () => {
    const experiment = getExperimentDefinition("horizontal_projectile");
    expect(experiment).toBeDefined();
    expect(experiment?.name).toBe("Horizontal Projectile");
    expect(experiment?.category).toBe("kinematics");
    expect(experiment?.status).toBe("connected");
    expect(experiment?.simulator.available).toBe(true);
    expect(experiment?.simulator.type).toBe("projectile_motion");
  });

  it("resolves projectile_motion alias for connected experiment route", () => {
    const experiment = getExperimentDefinition("projectile_motion");
    expect(experiment).toBeDefined();
    expect(experiment?.id).toBe("horizontal_projectile");
    expect(experiment?.simulator.type).toBe("projectile_motion");
    expect(experiment?.simulator.available).toBe(true);
  });

  it("contains valid preview configuration for projectile preview", () => {
    const experiment = getExperimentDefinition("horizontal_projectile");
    expect(experiment?.preview.type).toBe("projectile");
    expect(experiment?.preview.enabled).toBe(true);
    expect(experiment?.preview.description).toBeTruthy();
  });

  it("contains valid preview configuration for non-projectile coming soon experiments", () => {
    const experiment = getExperimentDefinition("angled_projectile");
    expect(experiment).toBeDefined();
    expect(experiment?.status).toBe("ui_ready");
    expect(experiment?.simulator.available).toBe(false);
    expect(experiment?.preview.type).toBe("projectile");
    expect(experiment?.preview.enabled).toBe(false);

    const incline = getExperimentDefinition("frictionless_incline");
    expect(incline).toBeDefined();
    expect(incline?.preview.type).toBe("inclined_plane");
    expect(incline?.simulator.available).toBe(false);
  });

  it("returns undefined for non-existent experiment identifiers", () => {
    const experiment = getExperimentDefinition("invalid_non_existent_id");
    expect(experiment).toBeUndefined();
  });

  it("verifies all experiments in registry have required educational metadata fields", () => {
    EXPERIMENT_REGISTRY.forEach((exp) => {
      expect(exp.theory.length).toBeGreaterThan(0);
      expect(exp.objectives.length).toBeGreaterThanOrEqual(2);
      expect(exp.howItWorks.length).toBeGreaterThan(0);
      expect(exp.keyVariables.length).toBeGreaterThanOrEqual(1);
      expect(exp.realWorldApplications.length).toBeGreaterThanOrEqual(1);
      expect(exp.difficulty).toMatch(/^(beginner|intermediate|advanced)$/);
      expect(exp.estimatedTime).toBeTruthy();
      expect(exp.preview.type).toBeTruthy();
      expect(exp.simulator.type).toBeTruthy();
    });
  });

  it("contains valid video metadata for connected horizontal_projectile experiment", () => {
    const experiment = getExperimentDefinition("horizontal_projectile");
    expect(experiment?.video).toBeDefined();
    expect(experiment?.video?.title).toBeTruthy();
    expect(experiment?.video?.duration).toBeTruthy();
    expect(experiment?.video?.provider).toBe("custom");
    expect(experiment?.video?.callouts?.length).toBeGreaterThanOrEqual(1);
  });
});
