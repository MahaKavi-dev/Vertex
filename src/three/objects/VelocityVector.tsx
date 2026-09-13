import { useFrame } from "@react-three/fiber";
import {
  ArrowHelper,
  Group,
  Vector3,
} from "three";
import { useEffect, useRef } from "react";

import { useUIStore } from "../../stores/uiStore";
import { getProjectileState } from "../physics/PhysicsSimulation";

export default function VelocityVector() {
  const groupRef = useRef<Group>(null);
  const arrowRef = useRef<ArrowHelper | null>(null);

  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    const arrow = new ArrowHelper(
      new Vector3(1, 0, 0),
      new Vector3(0, 0, 0),
      1,
      0x22c55e
    );

    arrowRef.current = arrow;
    group.add(arrow);

    return () => {
      group.clear();
      arrow.dispose();
      arrowRef.current = null;
    };
  }, []);

  useFrame(() => {
    const group = groupRef.current;
    const arrow = arrowRef.current;

    if (!group || !arrow) return;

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

    if (!simulationRunning && state.simulationTime === 0) {
      group.visible = true;
    }

    const velocity = new Vector3(
      state.velocity.x,
      state.velocity.y,
      state.velocity.z
    );

    const speed = velocity.length();

    if (speed < 0.001) {
      group.visible = false;
      return;
    }

    group.visible = true;

    const direction = velocity.normalize();
    const arrowLength = Math.max(0.5, speed * scale);

    arrow.setDirection(direction);
    arrow.setLength(arrowLength);
  });

  return <group ref={groupRef} />;
}