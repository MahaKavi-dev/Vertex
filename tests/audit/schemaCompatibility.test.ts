import { describe, expect, it } from "vitest";
import { EXPERIMENT_CONFIG_SCHEMAS, getDefaultConfigForExperiment, getSchemaForExperiment } from "../../src/modules/experiments/experimentConfigSchemas";

describe("M3 schema migration compatibility", () => {
  it("provides new defaults and removes obsolete settings", () => {
    expect(getDefaultConfigForExperiment("work_done").mass).toBe(2);
    expect(getDefaultConfigForExperiment("lever_experiment").effortForce).toBe(50);
    expect("damping" in getDefaultConfigForExperiment("spring_mass_oscillator")).toBe(false);
    expect(EXPERIMENT_CONFIG_SCHEMAS.inclined_plane).toBeUndefined();
  });

  it("loads legacy configurations by merging schema defaults", () => {
    const oldWork = { force: 100, distance: 10, angle: 0 };
    const defaults = getDefaultConfigForExperiment("work_done");
    expect({ ...defaults, ...oldWork }).toEqual({ force: 100, distance: 10, angle: 0, mass: 2 });
    expect(getSchemaForExperiment("work_done").fields.some((field) => field.name === "mass")).toBe(true);
  });

  it("marks fixed settings locked and neutral settings explain their model", () => {
    const projectile = getSchemaForExperiment("horizontal_projectile");
    expect(projectile.fields.find((field) => field.name === "launchAngle")?.locked).toBe(true);
    expect(projectile.fields.find((field) => field.name === "mass")?.neutralReason).toBeTruthy();
  });
});
