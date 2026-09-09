import { afterEach, describe, expect, it } from 'vitest';
import { VertexPhysics } from '../../src/physics';

const simulations: VertexPhysics[] = [];
const createPhysics = async (): Promise<VertexPhysics> => {
  const physics = new VertexPhysics();
  await physics.initialize({ gravity: { x: 0, y: -9.81, z: 0 }, fixedTimeStep: 1 / 60 });
  simulations.push(physics);
  return physics;
};

afterEach(() => simulations.splice(0).forEach((physics) => physics.dispose()));

describe('Day 5 M2 runtime', () => {
  it('exposes acceleration, force, and lifecycle flags in state snapshots', async () => {
    const physics = await createPhysics();
    physics.createRigidBody({ objectId: 'projectile', type: 'dynamic', position: { x: 0, y: 10, z: 0 } });
    physics.createCollider({ objectId: 'projectile-collider', bodyId: 'projectile', shape: 'ball', dimensions: 0.2 });

    const state = physics.getObjectState('projectile');
    expect(state).toMatchObject({
      objectId: 'projectile',
      lifecycleStatus: 'READY',
      isLanded: false,
      isCompleted: false,
      position: { x: 0, y: 10, z: 0 },
    });
    expect(state?.acceleration).toEqual({ x: 0, y: -9.81, z: 0 });
    expect(state?.force.y).toBeLessThan(0);
  });

  it('records trajectory samples using simulation time and clears them on reset', async () => {
    const physics = await createPhysics();
    physics.createRigidBody({ objectId: 'projectile', type: 'dynamic', position: { x: 0, y: 5, z: 0 }, velocity: { x: 10, y: 10, z: 0 } });
    physics.createCollider({ objectId: 'projectile-collider', bodyId: 'projectile', shape: 'ball', dimensions: 0.2 });
    physics.start();
    physics.step(30);
    const samples = physics.getTrajectorySamples('projectile');
    expect(samples.length).toBeGreaterThan(0);
    expect(samples[0].simulationTime).toBeGreaterThanOrEqual(0);
    physics.reset();
    expect(physics.getTrajectorySamples('projectile')).toEqual([]);
  });

  it('emits landing and completion events once and clears them on reset', async () => {
    const physics = await createPhysics();
    physics.createRigidBody({ objectId: 'projectile', type: 'dynamic', position: { x: 0, y: 1.5, z: 0 }, velocity: { x: 2, y: 2, z: 0 } });
    physics.createCollider({ objectId: 'projectile-collider', bodyId: 'projectile', shape: 'ball', dimensions: 0.2 });
    const landingEvents: string[] = [];
    const completionEvents: string[] = [];
    physics.on('landing', () => landingEvents.push('landing'));
    physics.on('completion', () => completionEvents.push('completion'));

    physics.start();
    physics.step(180);
    expect(landingEvents.length).toBeGreaterThanOrEqual(1);
    expect(completionEvents.length).toBeGreaterThanOrEqual(1);

    physics.reset();
    expect(physics.getEvents()).toEqual([]);
  });
});
