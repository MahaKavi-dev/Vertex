import { afterEach, describe, expect, it } from 'vitest';
import { createExperimentScenario, experimentScenarioRegistry } from '../../src/physics/scenarios/scenarioRegistry';
import type {
  SceneDocument,
  SceneDocumentV2,
  SceneObject,
} from '../../src/modules/physics/types/scene';

const scene: SceneDocument = { version: 1, gravity: 9.81, objects: [{ id: 'test-ball', type: 'ball', position: [0, 2, 0], rotation: [0, 0, 0], size: [0.5, 0.5, 0.5], mass: 1, isStatic: false, friction: 0.3, restitution: 0.5, initialVelocity: [1, 0, 0], color: '#ffaa00' }] };

describe('sandbox scenario registration and Rapier runtime', () => {
  let scenario: ReturnType<typeof createExperimentScenario> | undefined;
  afterEach(() => { scenario?.dispose(); scenario = undefined; });
  it('registers every experiment ID and creates an M2 sandbox runtime', async () => {
    for (const id of ['work_done','potential_to_kinetic','spring_potential','elastic_collision','inelastic_collision','ball_vs_wall','uniform_circular_motion','rotational_motion','torque_and_balance','lever_experiment','spring_mass_oscillator','simple_pendulum','damped_oscillation','wave_motion']) {
      expect(experimentScenarioRegistry.has(id)).toBe(true);
    }
    scenario = createExperimentScenario('sandbox', scene);
    await scenario.initialize();
    scenario.start();
    scenario.step(10);
    expect(scenario.getState().objects.some((object) => object.objectId === 'test-ball')).toBe(true);
    scenario.pause();
    scenario.reset();
  });
});

const sandboxObject = (
  id: string,
  values: Partial<SceneObject> = {},
): SceneObject => ({
  id,
  type: 'ball',
  position: [0, 1, 0],
  rotation: [0, 0, 0],
  size: [0.4, 0.4, 0.4],
  mass: 1,
  isStatic: false,
  friction: 0,
  restitution: 0,
  initialVelocity: [0, 0, 0],
  color: '#ffffff',
  ...values,
});

const v2Scene = (
  objects: SceneObject[],
  joints: SceneDocumentV2['joints'] = [],
  gravity = 9.81,
): SceneDocumentV2 => ({ version: 2, gravity, objects, joints });

describe('sandbox v2 joints and safety', () => {
  const active: Array<{ dispose(): void }> = [];
  afterEach(() => active.splice(0).forEach((item) => item.dispose()));

  const create = async (document: SceneDocumentV2 | SceneDocument) => {
    const created = createExperimentScenario('sandbox', document);
    active.push(created);
    await created.initialize();
    return created;
  };

  it('runs a spring oscillator at the mass-spring period', async () => {
    const k = 100;
    const mass = 1;
    const expectedPeriod = 2 * Math.PI * Math.sqrt(mass / k);
    const created = await create(v2Scene(
      [sandboxObject('mass', { position: [1.5, 0, 0], size: [0.2, 0.2, 0.2], mass })],
      [{
        id: 'spring-1', type: 'spring', objectA: 'mass', objectB: null,
        anchorA: [0, 0, 0], anchorB: [0, 0, 0],
        restLength: 1, stiffness: k, damping: 0,
      }],
      0,
    ));
    created.start();
    const crosses: number[] = [];
    let lastDisplacement = 1;
    for (let step = 0; step < 240 * 4; step += 1) {
      created.step();
      const x = created.getState().objects.find((item) => item.objectId === 'mass')!.position.x;
      const displacement = x - 1;
      if (step > 0 && lastDisplacement > 0 && displacement <= 0) {
        crosses.push(created.getState().simulationTime);
      }
      lastDisplacement = displacement;
    }
    expect(crosses.length).toBeGreaterThanOrEqual(2);
    const measuredPeriod = 2 * (crosses[1] - crosses[0]);
    expect(Math.abs(measuredPeriod - expectedPeriod)).toBeLessThan(0.12);
  }, 15000);

  it('keeps a rope within restLength and supports a world anchor', async () => {
    const restLength = 2;
    const created = await create(v2Scene(
      [sandboxObject('pendulum', {
        position: [0, 3, 0],
        size: [0.2, 0.2, 0.2],
        initialVelocity: [2, 0, 0],
      })],
      [{
        id: 'rope-1', type: 'rope', objectA: 'pendulum', objectB: null,
        anchorA: [0, 0, 0], anchorB: [0, 5, 0],
        restLength, stiffness: 0, damping: 0,
      }],
      9.81,
    ));
    created.start();
    let maximumLength = 0;
    for (let step = 0; step < 480; step += 1) {
      created.step();
      const state = created.getState().objects.find((item) => item.objectId === 'pendulum')!;
      maximumLength = Math.max(maximumLength,
        Math.hypot(state.position.x, state.position.y - 5, state.position.z));
    }
    expect(maximumLength).toBeLessThanOrEqual(restLength + 0.03);
  });

  it('runs an anchored hinge pendulum', async () => {
    const length = 1;
    const created = await create(v2Scene(
      [sandboxObject('hinge-bob', {
        position: [1, 0, 0],
        size: [0.3, 0.3, 0.3],
      })],
      [{
        id: 'hinge-1', type: 'hinge', objectA: 'hinge-bob', objectB: null,
        anchorA: [-1, 0, 0], anchorB: [0, 0, 0],
        restLength: length, stiffness: 0, damping: 0,
      }],
      9.81,
    ));
    created.start();
    created.step(240);
    const bob = created.getState().objects.find((item) => item.objectId === 'hinge-bob')!;
    expect(Math.abs(Math.hypot(bob.position.x, bob.position.y))).toBeCloseTo(length, 1);
  });

  it('keeps v1 scenes working and reports missing joint objects clearly', async () => {
    const one = await create(scene);
    one.start();
    one.step(10);
    expect(one.getState().objects.filter((item) => item.objectId !== 'sandbox-ground')).toHaveLength(1);

    expect(() => createExperimentScenario('sandbox', v2Scene(
      [sandboxObject('existing')],
      [{
        id: 'bad-joint', type: 'spring', objectA: 'missing', objectB: null,
        anchorA: [0, 0, 0], anchorB: [0, 0, 0],
        restLength: 1, stiffness: 10, damping: 1,
      }],
    ))).toThrow(/objectA "missing" does not exist/);
  });

  it('handles 50 objects, rejects extreme values, and separates overlapping spawns', async () => {
    const objects = Array.from({ length: 50 }, (_, index) =>
      sandboxObject(`object-${index}`, {
        position: [0, 5, 0],
        mass: 1,
        initialVelocity: index === 0 ? [900, 0, 0] : [0, 0, 0],
      }));
    const created = await create(v2Scene(objects, [], 0));
    const initial = created.getState();
    created.start();
    created.step(240);
    expect(created.getState().objects.filter((item) => item.objectId !== 'sandbox-ground')).toHaveLength(50);
    const initialObjects = initial.objects.filter((item) => item.objectId !== 'sandbox-ground');
    expect(initialObjects[1].position.x - initialObjects[0].position.x).not.toBe(0);
    created.reset();
    expect(created.getState()).toEqual(initial);

    expect(() => createExperimentScenario('sandbox', v2Scene([
      sandboxObject('extreme', { position: [1001, 0, 0], initialVelocity: [1001, 0, 0] }),
    ], [], 0))).toThrow(/position|velocity/);
  }, 15000);

  it('stops a body at the world boundary and emits a warning event', async () => {
    const created = await create(v2Scene([
      sandboxObject('leaving', {
        position: [999, 5, 0],
        size: [0.4, 0.4, 0.4],
        initialVelocity: [900, 0, 0],
      }),
    ], [], 0));
    created.start();
    created.step();
    const warnings = created.drainEvents().filter((event) => event.type === 'warning');
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toEqual(expect.objectContaining({
      type: 'warning',
      objectId: 'leaving',
      data: expect.objectContaining({ reason: 'world-boundary' }),
    }));
    const stopped = created.getState().objects.find((item) => item.objectId === 'leaving')!;
    expect(stopped.velocity).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('restores exact spring and rope joint start state after reset', async () => {
    const created = await create(v2Scene(
      [sandboxObject('a', { position: [0, 2, 0] }), sandboxObject('b', { position: [1, 2, 0] })],
      [
        {
          id: 'spring', type: 'spring', objectA: 'a', objectB: 'b',
          anchorA: [0, 0, 0], anchorB: [0, 0, 0],
          restLength: 1, stiffness: 20, damping: 1,
        },
        {
          id: 'rope', type: 'rope', objectA: 'b', objectB: null,
          anchorA: [0, 0, 0], anchorB: [0, 4, 0],
          restLength: 2, stiffness: 0, damping: 0,
        },
      ],
      0,
    ));
    const initial = created.getState();
    created.start();
    created.step(120);
    created.reset();
    expect(created.getState()).toEqual(initial);
  });

  it('the registry guard still rejects unsupported IDs clearly', () => {
    expect(() => createExperimentScenario('not_a_real_physics_experiment', {})).toThrow(
      /Unsupported physics scenario/,
    );
  });
});
