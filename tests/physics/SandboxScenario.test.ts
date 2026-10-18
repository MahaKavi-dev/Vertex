import { afterEach, describe, expect, it } from 'vitest';
import type { SceneDocument } from '../../src/modules/physics/types/scene';
import { createExperimentScenario, SandboxScenario } from '../../src/physics';

const scenarios: SandboxScenario[] = [];

const object = (
  id: string,
  type: SceneDocument['objects'][number]['type'],
  values: Partial<SceneDocument['objects'][number]> = {},
): SceneDocument['objects'][number] => ({
  id,
  type,
  position: [0, 1, 0],
  rotation: [0, 0, 0],
  size: [1, 1, 1],
  mass: 1,
  isStatic: false,
  friction: 0,
  restitution: 0,
  initialVelocity: [0, 0, 0],
  color: '#ffffff',
  ...values,
});

const scene = (objects: SceneDocument['objects'], gravity = 9.81): SceneDocument => ({
  version: 1,
  gravity,
  objects,
});

const createScenario = async (document: SceneDocument): Promise<SandboxScenario> => {
  const scenario = createExperimentScenario('sandbox', document);
  if (!(scenario instanceof SandboxScenario)) {
    throw new Error('sandbox must use SandboxScenario.');
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('sandbox scenario', () => {
  it('creates registry scenarios from SceneDocument and matches free fall', async () => {
    const scenario = await createScenario(scene([
      object('falling-ball', 'ball', {
        position: [0, 10, 0],
        size: [0.4, 0.4, 0.4],
        mass: 2,
      }),
    ]));
    const initial = scenario.getState();
    const elapsed = 0.5;
    const steps = Math.round(elapsed * 240);

    expect(initial.objects).toHaveLength(1);
    expect(initial.objects[0].objectId).toBe('falling-ball');
    expect(initial.objects[0].position).toEqual({ x: 0, y: 10, z: 0 });
    expect(initial.objects[0].velocity).toEqual({ x: 0, y: 0, z: 0 });

    scenario.start();
    scenario.pause();
    scenario.step(10);
    expect(scenario.getState().simulationTime).toBe(0);
    scenario.resume();
    scenario.step(steps);
    const state = scenario.getState().objects[0];
    const expectedY = 10 - 0.5 * 9.81 * elapsed ** 2;
    expect(state.position.y).toBeCloseTo(expectedY, 2);
    expect(state.velocity.y).toBeCloseTo(-9.81 * elapsed, 2);
  });

  it('lets a frictionless box slide down a rotated ramp', async () => {
    const angle = Math.PI / 6;
    const scenario = await createScenario(scene([
      object('ramp', 'ramp', {
        position: [0, 0, 0],
        rotation: [0, 0, angle],
        size: [8, 0.2, 2],
        mass: 0,
        isStatic: true,
        friction: 0,
      }),
      object('box', 'box', {
        position: [-1.5, -0.5, 0],
        size: [0.4, 0.4, 0.4],
        friction: 0,
      }),
    ]));
    const initialX = scenario.getState().objects.find(({ objectId }) => objectId === 'box')!.position.x;

    scenario.start();
    scenario.step(240);
    const box = scenario.getState().objects.find(({ objectId }) => objectId === 'box')!;
    expect(box.position.x).toBeLessThan(initialX - 0.1);
    expect(box.velocity.x).toBeLessThan(0);
  });

  it('bounces a moving ball from a wall according to restitution', async () => {
    const restitution = 0.8;
    const scenario = await createScenario(scene([
      object('wall', 'wall', {
        position: [0, 0, 0],
        size: [0.2, 5, 5],
        mass: 0,
        isStatic: true,
        restitution,
      }),
      object('bounce-ball', 'ball', {
        position: [-2, 0, 0],
        size: [0.4, 0.4, 0.4],
        initialVelocity: [5, 0, 0],
        restitution,
      }),
    ]));
    scenario.start();
    scenario.step(240);
    const ball = scenario.getState().objects.find(({ objectId }) => objectId === 'bounce-ball')!;
    expect(ball.velocity.x).toBeCloseTo(-restitution * 5, 0);
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({
      type: 'collision',
      phase: 'started',
    }));
  });

  it('keeps static objects fixed and reset restores every initial state value', async () => {
    const scenario = await createScenario(scene([
      object('static-platform', 'platform', {
        position: [1, 2, 3],
        rotation: [0.1, 0.2, 0.3],
        size: [3, 0.2, 2],
        mass: 0,
        isStatic: true,
        initialVelocity: [5, 6, 7],
      }),
      object('moving-box', 'box', {
        position: [0, 5, 0],
        initialVelocity: [1, 0, 0],
      }),
    ]));
    const initial = scenario.getState();

    scenario.start();
    scenario.step(60);
    const staticState = scenario.getState().objects.find(({ objectId }) => objectId === 'static-platform')!;
    expect(staticState.position).toEqual({ x: 1, y: 2, z: 3 });
    expect(staticState.velocity).toEqual({ x: 0, y: 0, z: 0 });

    scenario.reset();
    expect(scenario.getState()).toEqual(initial);
    expect(scenario.drainEvents()).toEqual([]);
  });

  it('runs and resets a scene with no objects', async () => {
    const scenario = await createScenario(scene([]));
    expect(scenario.getState().objects).toEqual([]);
    scenario.start();
    expect(scenario.step(10).simulationTime).toBeGreaterThan(0);
    scenario.reset();
    expect(scenario.getState()).toEqual({
      lifecycle: 'READY',
      simulationTime: 0,
      objects: [],
    });
  });

  it('rejects unknown object types with an explicit error', () => {
    const unknownObject = object('mystery', 'box');
    (unknownObject as { type: string }).type = 'capsule';
    expect(() => createExperimentScenario('sandbox', scene([unknownObject]))).toThrow(
      'Invalid sandbox scene: objects[0].type "capsule" is not supported.',
    );
  });
});
