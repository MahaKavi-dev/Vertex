import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";

import { useUIStore } from "../../stores/uiStore";
import { createProjectileSimulation } from "../physics/PhysicsSimulation";

export default function Projectile() {
  const projectileRef = useRef<Mesh>(null);

  const simulationRef = useRef<
    ReturnType<typeof createProjectileSimulation> | null
  >(null);

  const accumulatorRef = useRef(0);

  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );

  const resetKey = useUIStore(
    (state) => state.resetKey
  );

  const replayKey = useUIStore(
    (state) => state.replayKey
  );

  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const projectileConfig = useUIStore((state) => state.projectileConfig);
  const genericConfig = useUIStore((state) => state.genericConfig);

  // Keep the simulation configuration referentially stable. Creating a new
  // object on every render made the initialization effect tear down and
  // recreate the Rapier world continuously because `config` was an effect
  // dependency. Zustand updates from the simulation then amplified that into
  // an infinite setup/render loop that could freeze the browser.
  const config = useMemo(
    () => ({
      ...projectileConfig,
      ...(["horizontal_projectile", "angled_projectile", "vertical_throw", "elevated_projectile", "projectile_motion"].includes(selectedExperiment)
        ? genericConfig
        : {}),
    }),
    [projectileConfig, genericConfig, selectedExperiment],
  );

  const completeSimulation = useUIStore(
    (state) => state.completeSimulation
  );

  const pauseSimulation = useUIStore(
    (state) => state.pauseSimulation
  );

  const setSimulationError = useUIStore(
    (state) => state.setSimulationError
  );

  useEffect(() => {
    let cancelled = false;

    const setup = async () => {
      try {
        const simulation = createProjectileSimulation(config);

        await simulation.initialize();

        if (cancelled) {
          simulation.physics.dispose();
          simulation.clearState();
          return;
        }

        simulationRef.current = simulation;
        accumulatorRef.current = 0;

        const scale = 0.08;

        if (projectileRef.current) {
          projectileRef.current.position.set(
            0,
            0.3 + (config.initialHeight + 0.18) * scale,
            0
          );
        }
      } catch (error) {
        console.error("Physics simulation initialization error:", error);
        if (!cancelled) {
          setSimulationError(
            "Unable to initialize the physics simulation. Please try again."
          );
          pauseSimulation();
        }
      }
    };

    setup();

    return () => {
      cancelled = true;

      simulationRef.current?.clearState();
      simulationRef.current?.physics.dispose();
      simulationRef.current = null;
    };
  }, [
    config,
    resetKey,
    replayKey,
    pauseSimulation,
    setSimulationError,
  ]);

  useFrame((_, delta) => {
  const simulation = simulationRef.current;
  const projectile = projectileRef.current;

  if (!simulation || !projectile) return;

  // Never advance a completed simulation.
  if (simulation.getLifecycle() === "COMPLETED") {
    completeSimulation();
    return;
  }

  if (!simulationRunning) {
    if (simulation.getLifecycle() === "RUNNING") {
      simulation.pause();
    }
    accumulatorRef.current = 0;
    return;
  }

  simulation.run();

  const fixedTimeStep = 1 / 60;
  const scale = 0.08;
  const maxSubSteps = 5;

  // Clamp delta to prevent startup hitches and tab switch frame stalls
  const clampedDelta = Math.min(delta, 0.1);
  accumulatorRef.current += clampedDelta;

  let subSteps = 0;
  while (accumulatorRef.current >= fixedTimeStep && subSteps < maxSubSteps) {
    simulation.update();
    accumulatorRef.current -= fixedTimeStep;
    subSteps += 1;

    if (simulation.getLifecycle() === "COMPLETED") {
      break;
    }
  }

  if (subSteps >= maxSubSteps) {
    accumulatorRef.current = 0;
  }

  const state = simulation.getState();

  if (!state) return;

  projectile.position.set(
    state.position.x * scale,
    0.3 + state.position.y * scale,
    state.position.z * scale
  );

  if (simulation.getLifecycle() === "COMPLETED") {
    completeSimulation();
  }
});

  return (
    <mesh
      ref={projectileRef}
      position={[
        0,
        0.3 + (config.initialHeight+0.18) * 0.08,
        0,
      ]}
    >
      <sphereGeometry args={[0.18, 32, 32]} />
      <meshStandardMaterial
        color="#ef4444"
        roughness={0.15}
        metalness={0.15}
        emissive="#7f1d1d"
        emissiveIntensity={0.15}
      />
    </mesh>
  );
}