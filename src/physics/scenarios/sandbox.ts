import { VertexPhysics } from '../VertexPhysics';
import { ScenarioAdvanceClock, type ExperimentScenario } from './ExperimentScenario';
import {
  upgradeSceneToV2,
  type SceneDocument,
  type SceneDocumentV2,
  type SceneObject,
} from '../../modules/physics/types/scene';
import { validateSceneDocument } from '../../modules/physics/validation/sceneValidator';
import { validateSceneDocumentV2 } from '../../modules/physics/validation/sceneV2Validator';
import type { PhysicsEvent, PhysicsSnapshot, PhysicsTrajectorySample } from '../types';

const quat = ([x, y, z]: [number, number, number]) => {
  const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
  return { x: s1 * c2 * c3 - c1 * s2 * s3, y: c1 * s2 * c3 + s1 * c2 * s3, z: c1 * c2 * s3 - s1 * s2 * c3, w: c1 * c2 * c3 + s1 * s2 * s3 };
};

export class SandboxScenario implements ExperimentScenario {
  readonly physics = new VertexPhysics();
  private readonly advanceClock = new ScenarioAdvanceClock();
  readonly experimentId = 'sandbox';
  readonly document: SceneDocumentV2;
  get lifecycle() { return this.physics.getLifecycle(); }
  private events: PhysicsEvent[] = [];
  constructor(document: SceneDocument | SceneDocumentV2 | unknown) {
    if (
      document !== null &&
      typeof document === 'object' &&
      'version' in document &&
      document.version === 2 &&
      'objects' in document &&
      Array.isArray(document.objects) &&
      'joints' in document &&
      Array.isArray(document.joints)
    ) {
      const objectIds = new Set(
        document.objects
          .filter((object) => object !== null && typeof object === 'object' && 'id' in object)
          .map((object) => String(object.id)),
      );
      for (const joint of document.joints) {
        if (joint === null || typeof joint !== 'object') continue;
        if ('id' in joint && 'objectA' in joint && typeof joint.objectA === 'string' &&
          !objectIds.has(joint.objectA)) {
          throw new Error(`Invalid sandbox joint "${String(joint.id)}": objectA "${joint.objectA}" does not exist.`);
        }
        if ('id' in joint && 'objectB' in joint && joint.objectB !== null &&
          typeof joint.objectB === 'string' && !objectIds.has(joint.objectB)) {
          throw new Error(`Invalid sandbox joint "${String(joint.id)}": objectB "${joint.objectB}" does not exist.`);
        }
      }
    }
    if (!validateSceneDocument(document) && !validateSceneDocumentV2(document)) {
      throw new Error('Invalid sandbox scene: expected a valid version 1 or version 2 SceneDocument.');
    }
    const v2Document = document.version === 2 ? document : upgradeSceneToV2(document);
    for (const joint of v2Document.joints ?? []) {
      const objectIds = new Set(v2Document.objects.map((object) => object.id));
      if (!objectIds.has(joint.objectA)) {
        throw new Error(`Invalid sandbox joint "${joint.id}": objectA "${joint.objectA}" does not exist.`);
      }
      if (joint.objectB !== null && !objectIds.has(joint.objectB)) {
        throw new Error(`Invalid sandbox joint "${joint.id}": objectB "${joint.objectB}" does not exist.`);
      }
    }
    for (const object of v2Document.objects) {
      if (object.position.some((value) => Math.abs(value) > 1000)) {
        throw new Error(`Invalid sandbox scene: objects["${object.id}"].position exceeds the world limit of 1000.`);
      }
      if (object.initialVelocity.some((value) => Math.abs(value) > 1000)) {
        throw new Error(`Invalid sandbox scene: objects["${object.id}"].initialVelocity exceeds 1000 m/s.`);
      }
    }
    this.document = v2Document;
  }
  async initialize(): Promise<void> {
    this.advanceClock.reset();
    await this.physics.initialize({
      gravity: { x: 0, y: -this.document.gravity, z: 0 },
      fixedTimeStep: 1 / 240,
      maxSpeed: 100,
      worldBoundary: {
        min: { x: -1000, y: -1000, z: -1000 },
        max: { x: 1000, y: 1000, z: 1000 },
      },
      completeOnGroundImpact: false,
    });
    this.physics.createRigidBody({ objectId: 'sandbox-ground', type: 'static', position: { x: 0, y: -0.25, z: 0 } });
    this.physics.createCollider({ objectId: 'sandbox-ground-shape', bodyId: 'sandbox-ground', shape: 'cuboid', dimensions: { x: 100, y: 0.25, z: 100 }, friction: 0.8 });
    const positions = this.separateOverlaps();
    for (const object of this.document.objects) this.addObject(object, positions.get(object.id) ?? object.position);
    this.addJoints();
  }
  private separateOverlaps(): Map<string, [number, number, number]> {
    const positions = new Map<string, [number, number, number]>();
    for (let index = 0; index < this.document.objects.length; index += 1) {
      const object = this.document.objects[index];
      const position: [number, number, number] = [...object.position];
      for (let previousIndex = 0; previousIndex < index; previousIndex += 1) {
        const previous = this.document.objects[previousIndex];
        const previousPosition = positions.get(previous.id) ?? previous.position;
        const distance = Math.hypot(
          position[0] - previousPosition[0],
          position[1] - previousPosition[1],
          position[2] - previousPosition[2],
        );
        const separation = 0.1 * Math.min(
          100,
          Math.max(object.size[0], object.size[1], object.size[2]),
        );
        if (distance < separation && !object.isStatic) {
          position[0] += 0.01 * (previousIndex + 1);
        }
      }
      positions.set(object.id, position);
    }
    return positions;
  }
  private addObject(object: SceneObject, position: [number, number, number]) {
    this.physics.createRigidBody({ objectId: object.id, type: object.isStatic ? 'static' : 'dynamic', mass: object.mass, position: { x: position[0], y: position[1], z: position[2] }, rotation: quat(object.rotation), velocity: { x: object.initialVelocity[0], y: object.initialVelocity[1], z: object.initialVelocity[2] } });
    const shape = object.type === 'ball' ? 'ball' : 'cuboid';
    const dimensions = shape === 'ball' ? Math.max(...object.size) / 2 : { x: object.size[0] / 2, y: object.size[1] / 2, z: object.size[2] / 2 };
    this.physics.createCollider({ objectId: `${object.id}-collider`, bodyId: object.id, shape, dimensions, friction: object.friction, restitution: object.restitution });
  }
  private addJoints(): void {
    for (const joint of this.document.joints) {
      if (joint.type === 'hinge') {
        this.physics.createAnchoredRevoluteJoint(
          joint.objectA,
          joint.objectB,
          { x: joint.anchorA[0], y: joint.anchorA[1], z: joint.anchorA[2] },
          { x: joint.anchorB[0], y: joint.anchorB[1], z: joint.anchorB[2] },
          { x: 0, y: 0, z: 1 },
        );
      }
    }
  }
  private getLocalAnchor(objectId: string, anchor: [number, number, number]) {
    const state = this.physics.getObjectState(objectId);
    if (!state) return null;
    const q = state.rotation;
    const x = anchor[0], y = anchor[1], z = anchor[2];
    const tx = 2 * (q.y * z - q.z * y);
    const ty = 2 * (q.z * x - q.x * z);
    const tz = 2 * (q.x * y - q.y * x);
    return {
      x: state.position.x + x + q.w * tx + q.y * tz - q.z * ty,
      y: state.position.y + y + q.w * ty + q.z * tx - q.x * tz,
      z: state.position.z + z + q.w * tz + q.x * ty - q.y * tx,
    };
  }
  private applySprings(): void {
    for (const joint of this.document.joints) {
      if (joint.type !== 'spring') continue;
      const pointA = this.getLocalAnchor(joint.objectA, joint.anchorA);
      const stateA = this.physics.getObjectState(joint.objectA);
      if (!pointA || !stateA) continue;
      let pointB: { x: number; y: number; z: number } | null = this.getWorldAnchor(joint.anchorB);
      let stateB = null;
      if (joint.objectB !== null) {
        pointB = this.getLocalAnchor(joint.objectB, joint.anchorB);
        stateB = this.physics.getObjectState(joint.objectB);
      }
      if (!pointB) continue;
      const dx = pointB.x - pointA.x;
      const dy = pointB.y - pointA.y;
      const dz = pointB.z - pointA.z;
      const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (length < 1e-9) continue;
      // Unit vector from anchor B toward anchor A. A positive extension is
      // displacement of A away from B, so the Hooke force points opposite it.
      const nx = -dx / length, ny = -dy / length, nz = -dz / length;
      const velocityB = stateB?.velocity ?? { x: 0, y: 0, z: 0 };
      const relativeSpeed =
        (velocityB.x - stateA.velocity.x) * nx +
        (velocityB.y - stateA.velocity.y) * ny +
        (velocityB.z - stateA.velocity.z) * nz;
      const scalar = -joint.stiffness * (length - joint.restLength) - joint.damping * relativeSpeed;
      this.physics.applyForce(joint.objectA, { x: scalar * nx, y: scalar * ny, z: scalar * nz });
      if (stateB && joint.objectB !== null) {
        this.physics.applyForce(joint.objectB, { x: -scalar * nx, y: -scalar * ny, z: -scalar * nz });
      }
    }
  }
  private getWorldAnchor(anchor: [number, number, number]) {
    return { x: anchor[0], y: anchor[1], z: anchor[2] };
  }
  private enforceRopes(): void {
    for (const joint of this.document.joints) {
      if (joint.type !== 'rope') continue;
      const stateA = this.physics.getObjectState(joint.objectA);
      const pointA = stateA ? this.getLocalAnchor(joint.objectA, joint.anchorA) : null;
      const stateB = joint.objectB === null ? null : this.physics.getObjectState(joint.objectB);
      const pointB = joint.objectB === null
        ? this.getWorldAnchor(joint.anchorB)
        : stateB ? this.getLocalAnchor(joint.objectB, joint.anchorB) : null;
      if (!stateA || !pointA || !pointB) continue;
      const dx = pointB.x - pointA.x, dy = pointB.y - pointA.y, dz = pointB.z - pointA.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance <= joint.restLength || distance < 1e-9) continue;
      const nx = dx / distance, ny = dy / distance, nz = dz / distance;
      const excess = distance - joint.restLength;
      if (stateB && joint.objectB !== null) {
        this.physics.setPosition(joint.objectA, {
          x: stateA.position.x + nx * excess * 0.5,
          y: stateA.position.y + ny * excess * 0.5,
          z: stateA.position.z + nz * excess * 0.5,
        });
        this.physics.setPosition(joint.objectB, {
          x: stateB.position.x - nx * excess * 0.5,
          y: stateB.position.y - ny * excess * 0.5,
          z: stateB.position.z - nz * excess * 0.5,
        });
      } else {
        this.physics.setPosition(joint.objectA, {
          x: stateA.position.x + nx * excess,
          y: stateA.position.y + ny * excess,
          z: stateA.position.z + nz * excess,
        });
      }
    }
  }
  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  restart(): void { this.advanceClock.reset(); this.physics.restart(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
    this.advanceClock.reset();
  }
  advance(dtSeconds: number): PhysicsSnapshot {
    return this.advanceClock.advance(
      dtSeconds,
      this.physics.getFixedTimeStep(),
      this.lifecycle === 'RUNNING',
      (steps) => this.step(steps),
      () => this.getState(),
    );
  }
  step(steps = 1): PhysicsSnapshot {
    if (this.lifecycle !== 'RUNNING') return this.getState();
    for (let index = 0; index < steps; index += 1) {
      this.applySprings();
      this.physics.step();
      this.enforceRopes();
      this.events.push(...this.physics.drainEvents());
    }
    return this.getState();
  }
  getState(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  getTrajectory(): PhysicsTrajectorySample[] { return this.physics.getAllTrajectorySamples(); }
  drainEvents(): PhysicsEvent[] { return this.events.splice(0).concat(this.physics.drainEvents()); }
  dispose(): void { this.physics.dispose(); }
}
