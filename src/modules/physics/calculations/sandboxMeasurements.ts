import type { PhysicsSnapshot } from "../../../physics/types";
import type { SceneDocument } from "../types/scene";

export interface SandboxObjectSpeed {
  id: string;
  speed: number;
  unit: "m/s";
}

export interface SandboxMeasurements {
  totalKineticEnergy: {
    id: "total_kinetic_energy";
    label: "Total Kinetic Energy";
    value: number;
    unit: "J";
  };
  objectSpeeds: SandboxObjectSpeed[];
}

/** Extracts live sandbox measurements by joining the validated scene with an M2 snapshot. */
export function extractSandboxMeasurements(
  scene: SceneDocument,
  snapshot: PhysicsSnapshot,
): SandboxMeasurements {
  let totalKineticEnergy = 0;
  const objectSpeeds = scene.objects.map((sceneObject) => {
    const state = snapshot.objects.find(({ objectId }) => objectId === sceneObject.id);
    const velocity = state?.velocity ?? { x: 0, y: 0, z: 0 };
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);

    if (!sceneObject.isStatic) {
      totalKineticEnergy += 0.5 * sceneObject.mass * speed ** 2;
    }

    return { id: sceneObject.id, speed, unit: "m/s" as const };
  });

  return {
    totalKineticEnergy: {
      id: "total_kinetic_energy",
      label: "Total Kinetic Energy",
      value: totalKineticEnergy,
      unit: "J",
    },
    objectSpeeds,
  };
}
