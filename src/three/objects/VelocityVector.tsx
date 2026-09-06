import { useFrame } from "@react-three/fiber";
import {
  ArrowHelper,
  Group,
  Vector3,
} from "three";
import { useRef } from "react";

import { useUIStore } from "../../stores/uiStore";
import { getProjectileState } from "../physics/PhysicsSimulation";

export default function VelocityVector() {
  const groupRef = useRef<Group>(null);

  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );

  useFrame(() => {
    const group = groupRef.current;

    if (!group) return;

    const state = getProjectileState();

    if (!state) {
      group.visible = false;
      return;
    }

    const scale = 0.08;

    group.position.set(
      state.position.x * scale,
      0.3 + state.position.y * scale,
      state.position.z * scale
    );

    if (!simulationRunning) {
      group.visible = true;
      return;
    }

    const velocity = new Vector3(
      state.velocity.x,
      state.velocity.y,
      state.velocity.z
    );

    const speed = velocity.length();

    group.clear();

    if (speed < 0.001) {
      group.visible = false;
      return;
    }

    group.visible = true;

    const direction = velocity.normalize();

    const arrowLength = Math.max(
      0.5,
      speed * scale
    );

    const arrow = new ArrowHelper(
      direction,
      new Vector3(0, 0, 0),
      arrowLength,
      0x22c55e
    );

    group.add(arrow);
  });

  return <group ref={groupRef} />;
}