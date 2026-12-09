import type { PhysicsSnapshot } from "../../../physics/types";
import type { SceneDocument, SceneDocumentV2 } from "../types/scene";

export interface SandboxObjectSpeed {
  id: string;
  speed: number;
  unit: "m/s";
}
export interface SandboxObjectMeasurement extends SandboxObjectSpeed {
  position: { x: number; y: number; z: number; unit: "m" };
  kineticEnergy: { value: number; unit: "J" };
  potentialEnergy: { value: number; unit: "J" };
}

export interface SandboxMeasurements {
  totalKineticEnergy: {
    id: "total_kinetic_energy";
    label: "Total Kinetic Energy";
    value: number;
    unit: "J";
  };
  objectSpeeds: SandboxObjectSpeed[];
  objects: SandboxObjectMeasurement[];
}

/** Extracts live sandbox measurements by joining the validated scene with an M2 snapshot. */
export function extractSandboxMeasurements(
  scene: SceneDocument | SceneDocumentV2,
  snapshot: PhysicsSnapshot,
): SandboxMeasurements {
  let totalKineticEnergy = 0;
  const objects = scene.objects.map((sceneObject) => {
    const state = snapshot.objects.find(({ objectId }) => objectId === sceneObject.id);
    const velocity = state?.velocity ?? { x: 0, y: 0, z: 0 };
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);
    const position = state?.position ?? { x: sceneObject.position[0], y: sceneObject.position[1], z: sceneObject.position[2] };
    const kineticEnergy = sceneObject.isStatic ? 0 : 0.5 * sceneObject.mass * speed ** 2;

    if (!sceneObject.isStatic) {
      totalKineticEnergy += kineticEnergy;
    }

    return { id: sceneObject.id, speed, unit: "m/s" as const, position: { ...position, unit: "m" as const }, kineticEnergy: { value: kineticEnergy, unit: "J" as const }, potentialEnergy: { value: sceneObject.mass * scene.gravity * position.y, unit: "J" as const } };
  });

  return {
    totalKineticEnergy: {
      id: "total_kinetic_energy",
      label: "Total Kinetic Energy",
      value: totalKineticEnergy,
      unit: "J",
    },
    objectSpeeds: objects.map(({ id, speed, unit }) => ({ id, speed, unit })), objects,
  };
}
