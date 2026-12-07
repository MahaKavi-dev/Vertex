import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";

import { useUIStore } from "../../stores/uiStore";
import { createProjectileSimulation } from "../physics/PhysicsSimulation";
import type { ProjectileMotionConfig } from "../../modules/physics/types/experiment";

function numberSetting(config: Record<string, unknown>, key: string, fallback: number): number {
  const value = config[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export default function Projectile() {
  const projectileRef = useRef<Mesh>(null);

  const simulationRef = useRef<
    ReturnType<typeof createProjectileSimulation> | null
  >(null);

  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );

  const resetKey = useUIStore(
    (state) => state.resetKey
  );

  const replayKey = useUIStore(
    (state) => state.replayKey
  );

  const genericConfig = useUIStore((state) => state.genericConfig);
  const config = useMemo(
    (): ProjectileMotionConfig => ({
      mass: numberSetting(genericConfig, "mass", 2),
      initialVelocity: numberSetting(genericConfig, "initialVelocity", 20),
      launchAngle: numberSetting(genericConfig, "launchAngle", 0),
      gravity: numberSetting(genericConfig, "gravity", 9.81),
      initialHeight: numberSetting(genericConfig, "initialHeight", 10),
      airResistance: numberSetting(genericConfig, "airResistance", 0),
    }),
    [genericConfig],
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
  const setSimulationInitializing = useUIStore(
    (state) => state.setSimulationInitializing
  );

  useEffect(() => {
    let cancelled = false;
    setSimulationInitializing(true);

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
      } finally {
        if (!cancelled) setSimulationInitializing(false);
      }
    };

    void setup();

    return () => {
      cancelled = true;
      setSimulationInitializing(false);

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
    setSimulationInitializing,
  ]);

  useFrame((_, delta) => {
    const simulation = simulationRef.current;
    const projectile = projectileRef.current;
    if (!simulation || !projectile) return;

    if (simulation.getLifecycle() === "COMPLETED") {
      completeSimulation();
      return;
    }

    if (!simulationRunning) {
      if (simulation.getLifecycle() === "RUNNING") simulation.pause();
      return;
    }

    simulation.run();
    simulation.advance(delta);

    const state = simulation.getState();
    if (!state) return;
    const scale = 0.08;
    projectile.position.set(
      state.position.x * scale,
      0.3 + state.position.y * scale,
      state.position.z * scale,
    );

    if (simulation.getLifecycle() === "COMPLETED") completeSimulation();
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