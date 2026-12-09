import { afterEach, describe, expect, it } from 'vitest';
import { createGenericSimulation, createProjectileSimulation } from '../../src/three/physics/PhysicsSimulation';
import { useUIStore } from '../../src/stores/uiStore';
import type { ProjectileMotionConfig } from '../../src/modules/physics/types/experiment';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const simulations: ReturnType<typeof createProjectileSimulation>[] = [];
const genericSimulations: ReturnType<typeof createGenericSimulation>[] = [];

const createTestConfig = (
      initialHeight = 0
    ): ProjectileMotionConfig => ({
      mass: 1,
      initialVelocity: 20,
      launchAngle: 45,
      gravity: 9.81,
      initialHeight,
      airResistance: 0,
    });
afterEach(() => {
  simulations.splice(0).forEach((simulation) => {
    simulation.clearState();
    simulation.physics.dispose();
  });
  genericSimulations.splice(0).forEach((simulation) => {
    simulation.clearState();
    simulation.physics.dispose();
  });
  useUIStore.getState().setSelectedExperiment("projectile_motion");
  useUIStore.getState().resetSimulation();
});

describe('M1 projectile simulation time bridge', () => {
  it('publishes the initial M2 simulation time', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();

    expect(useUIStore.getState().simulationTime).toBe(0);
  });

  it('publishes fixed-step time while running and holds it while paused', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.update();
    const runningTime = useUIStore.getState().simulationTime;
    simulation.pause();
    simulation.update();

    expect(runningTime).toBeCloseTo(1 / 60, 12);
    expect(useUIStore.getState().simulationTime).toBe(runningTime);
  });

  it('advances fine-step scenarios by elapsed frame time instead of one internal tick', async () => {
    const config = getDefaultConfigForExperiment("spring_potential");
    const simulation = createGenericSimulation("spring_potential", config);
    genericSimulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.advance(1 / 60);

    expect(simulation.getState()?.simulationTime).toBeCloseTo(1 / 60, 6);
  });

  it('keeps the fine-step potential-to-kinetic scenario at real-time speed', async () => {
    const config = getDefaultConfigForExperiment("potential_to_kinetic");
    const simulation = createGenericSimulation("potential_to_kinetic", config);
    genericSimulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.advance(1 / 60);

    expect(simulation.getState()?.simulationTime).toBeCloseTo(1 / 60, 6);
  });

  it('uses the numerical scenario advance contract at real-time speed', async () => {
    const config = getDefaultConfigForExperiment("spring_mass_oscillator");
    const simulation = createGenericSimulation("spring_mass_oscillator", config);
    genericSimulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.advance(1 / 60);

    expect(simulation.getState()?.simulationTime).toBeCloseTo(1 / 60, 6);
  });

  it('publishes the final M2 time after completion', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    for (let index = 0; index < 600 && simulation.getLifecycle() === 'RUNNING'; index += 1) {
      simulation.update();
    }

    expect(simulation.getLifecycle()).toBe('COMPLETED');
    expect(useUIStore.getState().simulationTime).toBe(simulation.physics.getSimulationTime());
    expect(useUIStore.getState().simulationTime).toBeGreaterThan(0);
  });

  it('resets the displayed time when a new runtime is initialized', async () => {
    const simulation = createProjectileSimulation(createTestConfig(5));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.update();
    expect(useUIStore.getState().simulationTime).toBeGreaterThan(0);

    simulation.clearState();
    expect(useUIStore.getState().simulationTime).toBe(0);
  });
});

describe('M1 projectile experiment lifecycle hardening', () => {
  it('resets stale simulation state when Run Again is invoked after completion', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    for (let index = 0; index < 600 && simulation.getLifecycle() === 'RUNNING'; index += 1) {
      simulation.update();
    }
    useUIStore.getState().completeSimulation();

    expect(useUIStore.getState().simulationCompleted).toBe(true);
    expect(useUIStore.getState().simulationSnapshots.length).toBeGreaterThan(0);

    // Act: Run Again (startSimulation while completed)
    useUIStore.getState().startSimulation();

    const state = useUIStore.getState();
    expect(state.simulationRunning).toBe(true);
    expect(state.simulationCompleted).toBe(false);
    expect(state.simulationTime).toBe(0);
    expect(state.simulationSnapshots).toEqual([]);
    expect(state.simulationMeasurements).toEqual([]);
  });

  it('preserves current state and snapshots during pause and resume', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    for (let index = 0; index < 5; index += 1) {
      simulation.update();
    }

    const snapshotCount = useUIStore.getState().simulationSnapshots.length;
    const pausedTime = useUIStore.getState().simulationTime;
    expect(snapshotCount).toBeGreaterThan(1);

    // Pause
    useUIStore.getState().pauseSimulation();
    expect(useUIStore.getState().simulationRunning).toBe(false);
    expect(useUIStore.getState().simulationTime).toBe(pausedTime);
    expect(useUIStore.getState().simulationSnapshots.length).toBe(snapshotCount);

    // Resume
    useUIStore.getState().startSimulation();
    expect(useUIStore.getState().simulationRunning).toBe(true);
    expect(useUIStore.getState().simulationTime).toBe(pausedTime);
    expect(useUIStore.getState().simulationSnapshots.length).toBe(snapshotCount);
  });

  it('completely cleans state when reset is executed', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.update();
    useUIStore.getState().completeSimulation();

    useUIStore.getState().resetSimulation();

    const state = useUIStore.getState();
    expect(state.editMode).toBe('edit');
    expect(state.simulationRunning).toBe(false);
    expect(state.simulationCompleted).toBe(false);
    expect(state.simulationTime).toBe(0);
    expect(state.simulationSnapshots).toEqual([]);
    expect(state.simulationMeasurements).toEqual([]);
  });

  it('invalidates simulation results when projectile configuration changes', async () => {
    const simulation = createProjectileSimulation(createTestConfig(0));
    simulations.push(simulation);

    await simulation.initialize();
    simulation.run();
    simulation.update();
    useUIStore.getState().completeSimulation();

    useUIStore.getState().setGenericConfig({
      ...useUIStore.getState().genericConfig,
      launchAngle: 60,
    });

    const state = useUIStore.getState();
    expect(state.simulationRunning).toBe(false);
    expect(state.simulationCompleted).toBe(false);
    expect(state.simulationTime).toBe(0);
    expect(state.simulationSnapshots).toEqual([]);
    expect(state.simulationMeasurements).toEqual([]);
  });

  it('populates store configuration and resets simulation when loadExperimentConfig is called', () => {
    const loadedConfig: ProjectileMotionConfig = {
      mass: 3.5,
      initialVelocity: 35,
      launchAngle: 30,
      gravity: 9.81,
      initialHeight: 4,
      airResistance: 0,
    };

    useUIStore.getState().loadExperimentConfig({
      name: "Loaded High Angle Test",
      description: "Test loaded experiment description",
      configuration: loadedConfig,
    });

    const state = useUIStore.getState();
    expect(state.experimentName).toBe("Loaded High Angle Test");
    expect(state.experimentDescription).toBe("Test loaded experiment description");
    expect(state.genericConfig).toMatchObject(loadedConfig);
    expect(state.simulationRunning).toBe(false);
    expect(state.simulationCompleted).toBe(false);
    expect(state.simulationTime).toBe(0);
    expect(state.simulationSnapshots).toEqual([]);
    expect(state.simulationMeasurements).toEqual([]);
    expect(state.editMode).toBe("edit");
  });

  it('resets AI explanation state when configuration changes or new run starts', () => {
    useUIStore.getState().setAIExplanation("Old explanation text");
    expect(useUIStore.getState().aiExplanation).toBe("Old explanation text");

    useUIStore.getState().setGenericConfig({
      ...useUIStore.getState().genericConfig,
      launchAngle: 50,
    });

    expect(useUIStore.getState().aiExplanation).toBeNull();
    expect(useUIStore.getState().aiLoading).toBe(false);
    expect(useUIStore.getState().aiError).toBeNull();
  });

  it('manages simulationError state and clears it across lifecycle resets', () => {
    useUIStore.getState().setSimulationError("Unable to initialize physics simulation.");
    expect(useUIStore.getState().simulationError).toBe("Unable to initialize physics simulation.");

    useUIStore.getState().startSimulation();
    expect(useUIStore.getState().simulationError).toBeNull();

    useUIStore.getState().setSimulationError("Initialization failed");
    expect(useUIStore.getState().simulationError).toBe("Initialization failed");

    useUIStore.getState().resetSimulation();
    expect(useUIStore.getState().simulationError).toBeNull();

    useUIStore.getState().setSimulationError("Initialization failed");
    useUIStore.getState().setGenericConfig({
      ...useUIStore.getState().genericConfig,
      launchAngle: 55,
    });
    expect(useUIStore.getState().simulationError).toBeNull();

    useUIStore.getState().setSimulationError("Initialization failed");
    useUIStore.getState().loadExperimentConfig({
      name: "Error Reset Test",
      configuration: createTestConfig(0),
    });
    expect(useUIStore.getState().simulationError).toBeNull();
  });
});