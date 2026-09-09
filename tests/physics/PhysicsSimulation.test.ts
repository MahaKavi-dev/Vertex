import { afterEach, describe, expect, it } from 'vitest';
import { createProjectileSimulation } from '../../src/three/physics/PhysicsSimulation';
import { useUIStore } from '../../src/stores/uiStore';
import type { ProjectileMotionConfig } from '../../src/modules/physics/types/experiment';

const simulations: ReturnType<typeof createProjectileSimulation>[] = [];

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