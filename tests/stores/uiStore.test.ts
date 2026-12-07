import { afterEach, describe, expect, it } from "vitest";
import { getDefaultConfigForExperiment } from "../../src/modules/experiments/experimentConfigSchemas";
import { useUIStore } from "../../src/stores/uiStore";

afterEach(() => {
  useUIStore.getState().setSelectedExperiment("projectile_motion");
  useUIStore.getState().resetSimulation();
});

describe("shared experiment configuration", () => {
  it("normalizes legacy saved settings with defaults and ignores stale or locked values", () => {
    useUIStore.getState().loadExperimentConfig({
      name: "Older horizontal run",
      experimentType: "horizontal_projectile",
      configuration: {
        initialVelocity: 48,
        launchAngle: 32,
        oldSetting: 99,
      },
    });

    const config = useUIStore.getState().genericConfig;
    expect(config.initialVelocity).toBe(48);
    expect(config.launchAngle).toBe(0);
    expect(config.gravity).toBe(getDefaultConfigForExperiment("horizontal_projectile").gravity);
    expect("oldSetting" in config).toBe(false);
  });

  it("marks edits dirty and clears prior run results so Run uses the updated values", () => {
    useUIStore.getState().setSelectedExperiment("angled_projectile");
    useUIStore.setState({
      simulationRunning: true,
      simulationCompleted: true,
      simulationTime: 2,
      simulationSnapshots: [{
        time: 2,
        position: { x: 4, y: 1, z: 0 },
        velocity: { x: 2, y: 0, z: 0 },
        acceleration: { x: 0, y: -9.81, z: 0 },
        height: 1,
        distance: 4,
        speed: 2,
      }],
    });

    const previousReplayKey = useUIStore.getState().replayKey;
    useUIStore.getState().setGenericConfig({
      ...useUIStore.getState().genericConfig,
      initialVelocity: 40,
    });

    const state = useUIStore.getState();
    expect(state.genericConfig.initialVelocity).toBe(40);
    expect(state.configurationDirty).toBe(true);
    expect(state.simulationRunning).toBe(false);
    expect(state.simulationCompleted).toBe(false);
    expect(state.simulationTime).toBe(0);
    expect(state.simulationSnapshots).toEqual([]);
    expect(state.simulationMeasurements).toEqual([]);
    expect(state.replayKey).toBe(previousReplayKey + 1);
  });

  it("fills newly added fields when loading an older saved experiment", () => {
    useUIStore.getState().loadExperimentConfig({
      name: "Legacy pendulum",
      experimentType: "simple_pendulum",
      configuration: { length: 3 },
    });

    expect(useUIStore.getState().genericConfig).toEqual({
      length: 3,
      mass: 1,
      initialAngle: 15,
      gravity: 9.81,
    });
  });
});
