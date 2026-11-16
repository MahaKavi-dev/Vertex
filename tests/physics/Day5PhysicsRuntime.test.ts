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
    physics.createRigidBody({ objectId: 'ground', type: 'static', position: { x: 0, y: -1, z: 0 } });
    physics.createCollider({
      objectId: 'ground-collider',
      bodyId: 'ground',
      shape: 'cuboid',
      dimensions: { x: 5_000, y: 1, z: 5_000 },
    });
    physics.createRigidBody({ objectId: 'projectile', type: 'dynamic', position: { x: 0, y: 1.5, z: 0 }, velocity: { x: 2, y: 2, z: 0 } });
    physics.createCollider({ objectId: 'projectile-collider', bodyId: 'projectile', shape: 'ball', dimensions: 0.2 });
    const landingEvents = [];
    const completionEvents = [];
    physics.on('landing', (event) => landingEvents.push(event));
    physics.on('completion', (event) => completionEvents.push(event));

    physics.start();
    physics.step(180);
    const events = physics.drainEvents();
    expect(events.filter((event) => event.type === 'collision' && event.phase === 'started')).toHaveLength(1);
    expect(landingEvents).toHaveLength(1);
    expect(landingEvents[0].preImpact).toMatchObject({
      position: expect.objectContaining({ y: expect.any(Number) }),
      velocity: expect.objectContaining({ y: expect.any(Number) }),
      simulationTime: expect.any(Number),
    });
    expect(completionEvents).toHaveLength(1);

    physics.reset();
    expect(physics.getEvents()).toEqual([]);
  });
});
