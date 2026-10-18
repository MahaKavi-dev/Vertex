import type { SceneDocument, SceneObject, SceneObjectType } from '../../modules/physics/types/scene';
import { VertexPhysics } from '../VertexPhysics';
import type { PhysicsEvent, PhysicsSnapshot, SimulationLifecycle } from '../types';
import type { ExperimentScenario } from './ExperimentScenario';

const OBJECT_TYPES: readonly SceneObjectType[] = ['ball', 'box', 'ramp', 'platform', 'wall'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isVector = (value: unknown): value is [number, number, number] =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((component) => typeof component === 'number' && Number.isFinite(component));

const quaternionFromEuler = ([x, y, z]: [number, number, number]) => {
  const c1 = Math.cos(x / 2);
  const c2 = Math.cos(y / 2);
  const c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2);
  const s2 = Math.sin(y / 2);
  const s3 = Math.sin(z / 2);

  return {
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * s2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3,
  };
};

const copySceneDocument = (value: unknown): SceneDocument => {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.objects)) {
    throw new Error('Invalid sandbox scene: expected a version 1 document with an objects array.');
  }
  if (typeof value.gravity !== 'number' || !Number.isFinite(value.gravity) || value.gravity < 0) {
    throw new Error('Invalid sandbox scene: gravity must be a finite, non-negative number.');
  }

  const ids = new Set<string>();
  const objects = value.objects.map((entry, index): SceneObject => {
    const label = `objects[${index}]`;
    if (!isRecord(entry)) throw new Error(`Invalid sandbox scene: ${label} must be an object.`);
    if (typeof entry.type !== 'string' || !OBJECT_TYPES.includes(entry.type as SceneObjectType)) {
      throw new Error(`Invalid sandbox scene: ${label}.type "${String(entry.type)}" is not supported.`);
    }
    if (typeof entry.id !== 'string' || entry.id.trim() === '') {
      throw new Error(`Invalid sandbox scene: ${label}.id must be a non-empty string.`);
    }
    if (ids.has(entry.id)) throw new Error(`Invalid sandbox scene: duplicate object id "${entry.id}".`);
    ids.add(entry.id);
    if (!isVector(entry.position)) throw new Error(`Invalid sandbox scene: ${label}.position must be three finite numbers.`);
    if (!isVector(entry.rotation)) throw new Error(`Invalid sandbox scene: ${label}.rotation must be three finite numbers.`);
    if (!isVector(entry.size) || entry.size.some((dimension) => dimension <= 0)) {
      throw new Error(`Invalid sandbox scene: ${label}.size must contain three positive finite dimensions.`);
    }
    if (!isVector(entry.initialVelocity)) {
      throw new Error(`Invalid sandbox scene: ${label}.initialVelocity must be three finite numbers.`);
    }
    if (typeof entry.mass !== 'number' || !Number.isFinite(entry.mass) || entry.mass < 0) {
      throw new Error(`Invalid sandbox scene: ${label}.mass must be a finite, non-negative number.`);
    }
    if (typeof entry.isStatic !== 'boolean') {
      throw new Error(`Invalid sandbox scene: ${label}.isStatic must be a boolean.`);
    }
    if (!entry.isStatic && entry.mass <= 0) {
      throw new Error(`Invalid sandbox scene: ${label}.mass must be greater than zero for dynamic objects.`);
    }
    if (typeof entry.friction !== 'number' || !Number.isFinite(entry.friction) || entry.friction < 0) {
      throw new Error(`Invalid sandbox scene: ${label}.friction must be a finite, non-negative number.`);
    }
    if (typeof entry.restitution !== 'number' || !Number.isFinite(entry.restitution) ||
      entry.restitution < 0 || entry.restitution > 1) {
      throw new Error(`Invalid sandbox scene: ${label}.restitution must be between zero and one.`);
    }
    if (typeof entry.color !== 'string') {
      throw new Error(`Invalid sandbox scene: ${label}.color must be a string.`);
    }

    return {
      id: entry.id,
      type: entry.type as SceneObjectType,
      position: [...entry.position],
      rotation: [...entry.rotation],
      size: [...entry.size],
      mass: entry.mass,
      isStatic: entry.isStatic,
      friction: entry.friction,
      restitution: entry.restitution,
      initialVelocity: [...entry.initialVelocity],
      color: entry.color,
    };
  });

  return { version: 1, gravity: value.gravity, objects };
};

/** Builds a Rapier runtime directly from M3's serializable scene document. */
export class SandboxScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  readonly sceneDocument: SceneDocument;
  private events: PhysicsEvent[] = [];

  constructor(sceneDocument: SceneDocument, physics = new VertexPhysics()) {
    this.sceneDocument = copySceneDocument(sceneDocument);
    this.physics = physics;
  }

  async initialize(): Promise<void> {
    this.events = [];
    await this.physics.initialize({
      gravity: { x: 0, y: -this.sceneDocument.gravity, z: 0 },
      fixedTimeStep: 1 / 240,
      completeOnGroundImpact: false,
    });

    for (const object of this.sceneDocument.objects) {
      const [x, y, z] = object.position;
      const [rx, ry, rz] = object.rotation;
      const [vx, vy, vz] = object.initialVelocity;
      const [sx, sy, sz] = object.size;

      this.physics.createRigidBody({
        objectId: object.id,
        type: object.isStatic ? 'static' : 'dynamic',
        ...(object.isStatic ? {} : { mass: object.mass }),
        position: { x, y, z },
        rotation: quaternionFromEuler([rx, ry, rz]),
        ...(object.isStatic ? {} : { velocity: { x: vx, y: vy, z: vz } }),
      });
      this.physics.createCollider({
        objectId: `sandbox-collider:${object.id}`,
        bodyId: object.id,
        shape: object.type === 'ball' ? 'ball' : 'cuboid',
        dimensions: object.type === 'ball'
          ? sx / 2
          : { x: sx / 2, y: sy / 2, z: sz / 2 },
        density: object.isStatic ? undefined : 0,
        friction: object.friction,
        restitution: object.restitution,
      });
    }
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  restart(): void { this.reset(); this.start(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
  }
  dispose(): void { this.physics.dispose(); }

  step(steps = 1): PhysicsSnapshot {
    if (this.lifecycle !== 'RUNNING') return this.snapshot;
    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      this.physics.step();
      this.events.push(...this.physics.drainEvents());
    }
    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }
}
