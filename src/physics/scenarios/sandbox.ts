import { VertexPhysics } from '../VertexPhysics';
import type { ExperimentScenario } from './ExperimentScenario';
import type { SceneDocument, SceneObject } from '../../modules/physics/types/scene';
import { validateSceneDocument } from '../../modules/physics/validation/sceneValidator';
import type { PhysicsEvent, PhysicsSnapshot, PhysicsTrajectorySample } from '../types';

const quat = ([x, y, z]: [number, number, number]) => {
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return { x: s1 * c2 * c3 - c1 * s2 * s3, y: c1 * s2 * c3 + s1 * c2 * s3, z: c1 * c2 * s3 - s1 * s2 * c3, w: c1 * c2 * c3 + s1 * s2 * s3 };
};

export class SandboxScenario implements ExperimentScenario {
  readonly physics = new VertexPhysics();
  readonly experimentId = 'sandbox';
  readonly document: SceneDocument;
  get lifecycle() { return this.physics.getLifecycle(); }
  private events: PhysicsEvent[] = [];
  constructor(document: SceneDocument) {
    this.document = document;
    if (!validateSceneDocument(document)) throw new Error('Invalid sandbox SceneDocument.');
  }
  async initialize(): Promise<void> {
    await this.physics.initialize({ gravity: { x: 0, y: -this.document.gravity, z: 0 } });
    this.physics.createRigidBody({ objectId: 'sandbox-ground', type: 'static', position: { x: 0, y: -0.25, z: 0 } });
    this.physics.createCollider({ objectId: 'sandbox-ground-shape', bodyId: 'sandbox-ground', shape: 'cuboid', dimensions: { x: 100, y: 0.25, z: 100 }, friction: 0.8 });
    for (const object of this.document.objects) this.addObject(object);
  }
  private addObject(object: SceneObject) {
    this.physics.createRigidBody({ objectId: object.id, type: object.isStatic ? 'static' : 'dynamic', mass: object.mass, position: { x: object.position[0], y: object.position[1], z: object.position[2] }, rotation: quat(object.rotation), velocity: { x: object.initialVelocity[0], y: object.initialVelocity[1], z: object.initialVelocity[2] } });
    const shape = object.type === 'ball' ? 'ball' : 'cuboid';
    const dimensions = shape === 'ball' ? Math.max(...object.size) / 2 : { x: object.size[0] / 2, y: object.size[1] / 2, z: object.size[2] / 2 };
    this.physics.createCollider({ objectId: `${object.id}-collider`, bodyId: object.id, shape, dimensions, friction: object.friction, restitution: object.restitution });
  }
  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  reset(): void { this.physics.reset(); }
  restart(): void { this.physics.restart(); }
  step(steps = 1): PhysicsSnapshot { this.physics.step(steps); return this.getState(); }
  getState(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  getTrajectory(): PhysicsTrajectorySample[] { return this.physics.getAllTrajectorySamples(); }
  drainEvents(): PhysicsEvent[] { return this.events.splice(0).concat(this.physics.drainEvents()); }
  dispose(): void { this.physics.dispose(); }
}
