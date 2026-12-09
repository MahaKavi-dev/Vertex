import { describe, expect, it } from "vitest";
import { experimentSpecIds, experimentSpecs } from "../../src/modules/physics/experimentSpecs";

describe("M3 stabilization specification audit", () => {
  it("declares all 25 required experiment IDs", () => {
    expect(experimentSpecIds).toHaveLength(25);
    for (const id of experimentSpecIds) expect(experimentSpecs[id]).toBeDefined();
  });

  it("requires classification metadata and independent theory/extractor functions", () => {
    const failures: string[] = [];
    for (const id of experimentSpecIds) {
      const spec = experimentSpecs[id];
      if (!spec.endCondition || spec.settings.some((setting) => setting.classification === "neutral" && !setting.neutralReason)) failures.push(`${id}: settings/end condition`);
      for (const measurement of spec.measurements) {
        if (typeof measurement.extract !== "function" || typeof measurement.theory !== "function") failures.push(`${id}.${measurement.id}: missing function`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
});
