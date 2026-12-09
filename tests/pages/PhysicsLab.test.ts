import { describe, expect, it } from "vitest";
import {
  getExperimentDefinition,
} from "../../src/modules/experiments/experimentRegistry";
import { useUIStore } from "../../src/stores/uiStore";

describe("PhysicsLab Contextual UX Contract", () => {
  it("resolves active experiment definition from registry for lab workspace", () => {
    const activeId = useUIStore.getState().selectedExperiment;
    const expDefinition = getExperimentDefinition(activeId);
    expect(expDefinition).toBeDefined();
    expect(expDefinition?.id).toBe("horizontal_projectile");
    expect(expDefinition?.name).toBe("Horizontal Projectile");
  });

  it("exposes valid simulation state and controls in Zustand store for lab shell", () => {
    const store = useUIStore.getState();
    expect(store.simulationRunning).toBe(false);
    expect(store.simulationCompleted).toBe(false);
    expect(typeof store.startSimulation).toBe("function");
    expect(typeof store.pauseSimulation).toBe("function");
    expect(typeof store.resetSimulation).toBe("function");
  });

  it("maintains default projectile parameters in the shared experiment configuration", () => {
    const config = useUIStore.getState().genericConfig;
    expect(config.initialHeight).toBeGreaterThanOrEqual(0);
    expect(config.initialVelocity).toBeGreaterThan(0);
    expect(config.gravity).toBeGreaterThan(0);
  });
});
