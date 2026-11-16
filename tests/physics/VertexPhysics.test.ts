import { afterEach, describe, expect, it } from 'vitest';
import { EARTH_GRAVITY, VertexPhysics } from '../../src/physics';

const simulations: VertexPhysics[] = [];
const createSimulation = async (): Promise<VertexPhysics> => {
  const physics = new VertexPhysics();
  await physics.initialize();
  simulations.push(physics);
  return physics;
};

afterEach(() => simulations.splice(0).forEach((physics) => physics.dispose()));

describe('VertexPhysics Day 1 foundation', () => {
  it('initializes an Earth-gravity world in the READY lifecycle', async () => {
    const physics = await createSimulation();
    expect(physics.getLifecycle()).toBe('READY');
    expect(physics.getGravity()).toEqual(EARTH_GRAVITY);
  });

  it('creates a dynamic rigid body, collider, and exposes its state', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'ball', type: 'dynamic', mass: 4, position: { x: 1, y: 3, z: 2 } });
    physics.createCollider({ objectId: 'ball-collider', bodyId: 'ball', shape: 'ball', dimensions: 0.5 });
    expect(physics.getObjectState('ball')).toMatchObject({ objectId: 'ball', position: { x: 1, y: 3, z: 2 }, simulationTime: 0 });
    expect(physics.getObjectState('ball')?.mass).toBeGreaterThan(0);
    physics.createRigidBody({ objectId: 'mass-only', type: 'dynamic', mass: 4 });
    expect(physics.getObjectState('mass-only')?.mass).toBeCloseTo(4, 10);
  });

  it('sets a dynamic body linear velocity through the public API', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });
    physics.setLinearVelocity('body', { x: 5, y: 0, z: 0 });
    physics.start(); physics.step(60);
    const state = physics.getObjectState('body')!;
    expect(state.position.x).toBeCloseTo(5, 1);
    expect(state.velocity.x).toBeCloseTo(5, 5);
  });

  it('applies an impulse and a persistent force to dynamic bodies', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'impulse-body', type: 'dynamic', position: { x: -2, y: 0, z: 0 } });
    physics.createCollider({ objectId: 'impulse-collider', bodyId: 'impulse-body', shape: 'ball', dimensions: 0.5 });
    physics.createRigidBody({ objectId: 'force-body', type: 'dynamic', mass: 10, position: { x: 2, y: 0, z: 0 } });
    physics.createCollider({ objectId: 'force-collider', bodyId: 'force-body', shape: 'ball', dimensions: 0.5 });
    physics.applyImpulse('impulse-body', { x: 5, y: 0, z: 0 });
    physics.applyForce('force-body', { x: 100, y: 0, z: 0 });
    physics.start(); physics.step(1);
    expect(physics.getObjectState('impulse-body')!.velocity.x).toBeGreaterThan(0);
    expect(physics.getObjectState('force-body')!.velocity.x).toBeGreaterThan(0);
  });

  it('uses additional mass to reduce the velocity change from an equal impulse', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'light', type: 'dynamic', mass: 1, position: { x: -2, y: 0, z: 0 } });
    physics.createCollider({ objectId: 'light-collider', bodyId: 'light', shape: 'ball', dimensions: 0.5 });
    physics.createRigidBody({ objectId: 'heavy', type: 'dynamic', mass: 10, position: { x: 2, y: 0, z: 0 } });
    physics.createCollider({ objectId: 'heavy-collider', bodyId: 'heavy', shape: 'ball', dimensions: 0.5 });
    physics.start(); physics.step(1);
    physics.applyImpulse('light', { x: 10, y: 0, z: 0 });
    physics.applyImpulse('heavy', { x: 10, y: 0, z: 0 });
    expect(physics.getObjectState('light')!.velocity.x).toBeGreaterThan(physics.getObjectState('heavy')!.velocity.x);
    expect(physics.getObjectState('heavy')!.mass).toBeGreaterThan(physics.getObjectState('light')!.mass!);
  });

  it('removes a body and its colliders permanently, including across reset', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });
    physics.createCollider({ objectId: 'body-collider', bodyId: 'body', shape: 'ball', dimensions: 0.5 });
    physics.removeRigidBody('body');
    expect(physics.getObjectState('body')).toBeUndefined();
    physics.reset();
    expect(physics.getObjectState('body')).toBeUndefined();
  });

  it('returns snapshots for all currently registered bodies', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'first', type: 'dynamic' });
    physics.createRigidBody({ objectId: 'second', type: 'static' });
    expect(physics.getAllObjectStates().map((state) => state.objectId)).toEqual(['first', 'second']);
  });

  it('rejects duplicate rigid-body and collider IDs', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });
    expect(() => physics.createRigidBody({ objectId: 'body', type: 'dynamic' })).toThrow('Rigid body already exists: body');
    physics.createCollider({ objectId: 'collider', bodyId: 'body', shape: 'ball', dimensions: 0.5 });
    expect(() => physics.createCollider({ objectId: 'collider', bodyId: 'body', shape: 'ball', dimensions: 0.5 })).toThrow('Collider already exists: collider');
  });

  it('moves a dynamic body under actual Rapier gravity with a fixed timestep', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'block', type: 'dynamic', position: { x: 0, y: 5, z: 0 } });
    physics.createCollider({ objectId: 'block-collider', bodyId: 'block', shape: 'cuboid', dimensions: { x: 0.5, y: 0.5, z: 0.5 } });
    physics.start();
    physics.step(60);
    const state = physics.getObjectState('block')!;
    expect(state.position.y).toBeLessThan(5);
    expect(state.velocity.y).toBeLessThan(0);
    expect(state.simulationTime).toBeCloseTo(1, 10);
  });

  it('keeps a body above the static ground surface on contact', async () => {
    const physics = new VertexPhysics();
    await physics.initialize({ completeOnGroundImpact: false });
    simulations.push(physics);
    physics.createRigidBody({ objectId: 'ground', type: 'static', position: { x: 0, y: -0.5, z: 0 } });
    physics.createCollider({
      objectId: 'ground-collider',
      bodyId: 'ground',
      shape: 'cuboid',
      dimensions: { x: 10, y: 0.5, z: 10 },
      restitution: 0,
    });
    physics.createRigidBody({ objectId: 'falling-block', type: 'dynamic', position: { x: 0, y: 5, z: 0 } });
    physics.createCollider({
      objectId: 'falling-block-collider',
      bodyId: 'falling-block',
      shape: 'cuboid',
      dimensions: { x: 0.5, y: 0.5, z: 0.5 },
      friction: 0.8,
      restitution: 0,
    });
    physics.start();
    physics.step(360);
    const block = physics.getObjectState('falling-block')!;
    expect(block.position.y).toBeGreaterThanOrEqual(0.49);
    expect(block.position.y).toBeLessThan(0.6);
  });

  it('does not advance while paused and continues after resume', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'block', type: 'dynamic', position: { x: 0, y: 5, z: 0 } });
    physics.createCollider({ objectId: 'block-collider', bodyId: 'block', shape: 'ball', dimensions: 0.5 });
    physics.start(); physics.step(1);
    physics.pause();
    const paused = physics.getObjectState('block')!;
    expect(() => physics.step(20)).toThrow('Cannot step physics lifecycle while PAUSED.');
    expect(physics.getObjectState('block')).toEqual(paused);
    physics.resume(); physics.step(1);
    expect(physics.getObjectState('block')!.simulationTime).toBeGreaterThan(paused.simulationTime);
  });

  it('notifies subscribers with renderer-safe snapshots after a simulation tick', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });
    const snapshots = [] as ReturnType<typeof physics.getSnapshot>[];
    const unsubscribe = physics.subscribe((snapshot) => snapshots.push(snapshot));
    physics.start();
    physics.step();
    unsubscribe();
    expect(snapshots).toContainEqual(expect.objectContaining({ lifecycle: 'RUNNING', simulationTime: 1 / 60 }));
    expect(snapshots.at(-1)?.objects[0]).toMatchObject({ objectId: 'body' });
  });

  it('rejects invalid lifecycle transitions', async () => {
    const physics = await createSimulation();
    expect(() => physics.pause()).toThrow('Cannot transition physics lifecycle from READY to PAUSED.');
    physics.start();
    expect(() => physics.start()).toThrow('Cannot transition physics lifecycle from RUNNING to RUNNING.');
    physics.complete();
    expect(physics.getLifecycle()).toBe('COMPLETED');
  });

  it('resets initial bodies, state, and lifecycle', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'block', type: 'dynamic', position: { x: 0, y: 5, z: 0 } });
    physics.createCollider({ objectId: 'block-collider', bodyId: 'block', shape: 'ball', dimensions: 0.5 });
    physics.start(); physics.step(30); physics.reset();
    expect(physics.getLifecycle()).toBe('READY');
    expect(physics.getObjectState('block')).toMatchObject({ position: { x: 0, y: 5, z: 0 }, simulationTime: 0 });
  });

  it('rejects stepping after stop and disposal', async () => {
    const physics = await createSimulation();
    physics.start();
    physics.stop();
    expect(() => physics.step()).toThrow('Cannot step physics lifecycle while STOPPED.');
    physics.dispose();
    expect(() => physics.step()).toThrow('Cannot step a disposed physics runtime.');
  });

  it('rejects non-finite gravity values', async () => {
    const physics = new VertexPhysics();
    await expect(physics.initialize({ gravity: { x: 0, y: Number.NaN, z: 0 } }))
      .rejects.toThrow('gravity must contain only finite numbers.');
    physics.dispose();
  });

  it('restarts from the original state and fixed simulation time', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic', position: { x: 0, y: 5, z: 0 } });
    physics.createCollider({ objectId: 'body-collider', bodyId: 'body', shape: 'ball', dimensions: 0.5 });
    physics.start();
    physics.step(3);
    physics.restart();
    expect(physics.getLifecycle()).toBe('RUNNING');
    expect(physics.getSimulationTime()).toBe(0);
    expect(physics.getObjectState('body')).toMatchObject({ position: { x: 0, y: 5, z: 0 }, simulationTime: 0 });
    physics.step();
    expect(physics.getSimulationTime()).toBeCloseTo(1 / 60, 12);
  });

  it('does not step after completion', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });
    physics.start();
    physics.complete();
    const completed = physics.getSnapshot();
    expect(() => physics.step()).toThrow('Cannot step physics lifecycle while COMPLETED.');
    expect(physics.getSnapshot()).toEqual(completed);
  });

  it('rejects non-finite motion inputs with a clear error', async () => {
    const physics = await createSimulation();
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });

    expect(() => physics.setLinearVelocity('body', { x: Number.NaN, y: 0, z: 0 }))
      .toThrow('velocity must contain only finite numbers.');
  });

  it('completes at its maximum simulated duration exactly once', async () => {
    const physics = new VertexPhysics();
    await physics.initialize({
      gravity: { x: 0, y: 0, z: 0 },
      fixedTimeStep: 0.25,
      maxSimulationDuration: 0.5,
    });
    simulations.push(physics);
    physics.createRigidBody({ objectId: 'body', type: 'dynamic' });
    physics.start();
    physics.step(20);

    expect(physics.getLifecycle()).toBe('COMPLETED');
    expect(physics.getSimulationTime()).toBeCloseTo(0.5, 12);
    expect(physics.drainEvents().filter((event) => event.type === 'completion')).toHaveLength(1);
  });

  it('applies torque to a revolute joint and reports its measured angle', async () => {
    const physics = new VertexPhysics();
    await physics.initialize({ gravity: { x: 0, y: 0, z: 0 } });
    simulations.push(physics);
    physics.createRigidBody({ objectId: 'pivot', type: 'static' });
    physics.createRigidBody({ objectId: 'lever', type: 'dynamic', mass: 1 });
    physics.createCollider({
      objectId: 'lever-collider',
      bodyId: 'lever',
      shape: 'cuboid',
      dimensions: { x: 1, y: 0.05, z: 0.1 },
    });
    physics.createAnchoredRevoluteJoint(
      'pivot',
      'lever',
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    physics.start();
    for (let index = 0; index < 30; index += 1) {
      physics.applyTorque('lever', { x: 0, y: 0, z: 10 });
      physics.step();
    }

    expect(Math.abs(physics.getRevoluteJointAngle('pivot', 'lever')!)).toBeGreaterThan(0);
    const lever = physics.getObjectState('lever')!;
    expect(Math.abs(lever.angularVelocity.z)).toBeGreaterThan(0);
    expect(Math.abs(physics.getRevoluteJointAngle('pivot', 'lever')!))
      .toBeCloseTo(Math.abs(2 * Math.atan2(lever.rotation.z, lever.rotation.w)), 5);
  });
});
