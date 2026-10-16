import { describe, expect, it } from "vitest";
import {
  EXPERIMENT_REGISTRY,
  getExperimentsByCategory,
  type ExperimentDefinition,
} from "../../src/modules/experiments/experimentRegistry";

describe("Experiments Discovery Page Data & Filtering Logic", () => {
  it("exposes all 25 registry experiments for discovery", () => {
    expect(EXPERIMENT_REGISTRY.length).toBe(25);
  });

  it("filters experiments by category accurately", () => {
    const kinematics = getExperimentsByCategory("kinematics");
    expect(kinematics.length).toBe(4);
    kinematics.forEach((exp) => {
      expect(exp.category).toBe("kinematics");
    });

    const dynamics = getExperimentsByCategory("dynamics");
    expect(dynamics.length).toBe(4);

    const incline = getExperimentsByCategory("inclined_plane");
    expect(incline.length).toBe(3);
  });

  it("filters experiments by case-insensitive search query", () => {
    const query = "projectile";
    const matches = EXPERIMENT_REGISTRY.filter(
      (exp) =>
        exp.name.toLowerCase().includes(query) ||
        exp.description.toLowerCase().includes(query) ||
        exp.categoryName.toLowerCase().includes(query)
    );

    expect(matches.length).toBeGreaterThanOrEqual(4);
    expect(matches.some((e) => e.id === "horizontal_projectile")).toBe(true);
    expect(matches.some((e) => e.id === "angled_projectile")).toBe(true);
  });

  it("filters experiments by difficulty rating", () => {
    const beginners = EXPERIMENT_REGISTRY.filter(
      (exp) => exp.difficulty === "beginner"
    );
    const intermediates = EXPERIMENT_REGISTRY.filter(
      (exp) => exp.difficulty === "intermediate"
    );
    const advanced = EXPERIMENT_REGISTRY.filter(
      (exp) => exp.difficulty === "advanced"
    );

    expect(beginners.length).toBeGreaterThan(0);
    expect(intermediates.length).toBeGreaterThan(0);
    expect(advanced.length).toBeGreaterThan(0);
    expect(beginners.length + intermediates.length + advanced.length).toBe(25);
  });

  it("filters experiments by simulator availability status", () => {
    const available = EXPERIMENT_REGISTRY.filter(
      (exp) => exp.simulator.available || exp.status === "connected"
    );
    const comingSoon = EXPERIMENT_REGISTRY.filter(
      (exp) => !exp.simulator.available && exp.status !== "connected"
    );

    expect(available.length).toBe(11);
    expect(available.every((exp) => exp.available === true)).toBe(true);
    expect(comingSoon.length).toBe(14);
  });

  it("sorts experiments by A-Z name order", () => {
    const sorted = [...EXPERIMENT_REGISTRY].sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    expect(sorted[0].name.localeCompare(sorted[1].name)).toBeLessThanOrEqual(0);
    expect(sorted[sorted.length - 1].name.localeCompare(sorted[0].name)).toBeGreaterThanOrEqual(0);
  });

  it("sorts experiments by difficulty rank", () => {
    const rank = { beginner: 1, intermediate: 2, advanced: 3 };
    const sorted = [...EXPERIMENT_REGISTRY].sort(
      (a, b) => rank[a.difficulty] - rank[b.difficulty]
    );

    expect(rank[sorted[0].difficulty]).toBeLessThanOrEqual(
      rank[sorted[sorted.length - 1].difficulty]
    );
  });

  it("handles non-matching query cleanly (empty state condition)", () => {
    const query = "non_existent_search_query_12345";
    const matches = EXPERIMENT_REGISTRY.filter(
      (exp) =>
        exp.name.toLowerCase().includes(query) ||
        exp.description.toLowerCase().includes(query)
    );

    expect(matches.length).toBe(0);
  });

  it("ensures preview metadata exists on every registry experiment for discovery rendering", () => {
    EXPERIMENT_REGISTRY.forEach((exp: ExperimentDefinition) => {
      expect(exp.preview.type).toBeTruthy();
      expect(exp.preview.description).toBeTruthy();
    });
  });
});
