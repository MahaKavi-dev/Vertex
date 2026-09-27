import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import type { Group, Mesh, Object3D } from "three";
import { useUIStore } from "../../stores/uiStore";
import { createGenericSimulation } from "../physics/PhysicsSimulation";
import type { PhysicsObjectState, Vector3 } from "../../physics/types";

const GENERIC_EXPERIMENTS = new Set([
  "falling_object", "constant_force", "different_masses", "opposing_forces",
  "frictionless_incline", "incline_with_friction", "critical_angle", "work_done",
  "potential_to_kinetic", "spring_potential", "elastic_collision", "inelastic_collision",
  "ball_vs_wall", "uniform_circular_motion", "rotational_motion", "torque_and_balance",
  "lever_experiment", "spring_mass_oscillator", "simple_pendulum", "damped_oscillation", "wave_motion",
]);

export function isGenericExperiment(experimentId: string) {
  return GENERIC_EXPERIMENTS.has(experimentId);
}

const SCALE = 0.08;
const GROUND_Y = 0.3;

function worldPosition(target: PhysicsObjectState | Vector3 | undefined) {
  if (!target) return [0, GROUND_Y, 0] as const;
  const pos = "position" in target ? target.position : target;
  return [
    pos.x * SCALE,
    GROUND_Y + Math.max(-2, pos.y) * SCALE,
    pos.z * SCALE,
  ] as const;
}

function SpringVisual({ extension }: { extension: number }) {
  const length = Math.max(0.8, 1.6 + extension * 0.7);
  return (
    <mesh position={[-length / 2, 0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.035, 0.035, length, 10]} />
      <meshStandardMaterial roughness={0.45} metalness={0.3} />
    </mesh>
  );
}

function PendulumVisual({ position }: { position: readonly [number, number, number] }) {
  const pivotWorld = worldPosition({ x: 0, y: 3, z: 0 });
  return (
    <>
      <mesh position={pivotWorld}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial roughness={0.25} metalness={0.6} color="#64748b" />
      </mesh>
      <Line
        points={[pivotWorld, position]}
        color="#60a5fa"
        lineWidth={2.5}
      />
    </>
  );
}

function CircularPath({ radius }: { radius: number }) {
  const centerWorld = worldPosition({ x: 0, y: 3, z: 0 });
  return (
    <>
      <mesh position={centerWorld}>
        <torusGeometry args={[radius, 0.018, 8, 96]} />
        <meshBasicMaterial color="#3b82f6" transparent opacity={0.45} />
      </mesh>
      <mesh position={centerWorld}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
    </>
  );
}

function InclineVisual({ angle, length = 10 }: { angle: number; length?: number }) {
  const rad = (angle * Math.PI) / 180;
  const lenWorld = length * SCALE;
  const midX = -5 + 0.5 * length * Math.cos(rad);
  const midY = 5 - 0.5 * length * Math.sin(rad);
  const midWorld = worldPosition({ x: midX, y: midY, z: 0 });
  const rampThickness = 0.06;

  return (
    <mesh position={[midWorld[0], midWorld[1] - rampThickness / 2, 0]} rotation={[0, 0, -rad]}>
      <boxGeometry args={[lenWorld, rampThickness, 1.5 * SCALE]} />
      <meshStandardMaterial roughness={0.75} metalness={0.1} color="#64748b" />
    </mesh>
  );
}

function WallVisual() {
  return (
    <mesh position={[0, 1.0, 0]}>
      <boxGeometry args={[0.25, 2, 3]} />
      <meshStandardMaterial roughness={0.75} metalness={0.1} />
    </mesh>
  );
}

function LeverVisual() {
  return (
    <>
      <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.16, 6, 0.16]} />
        <meshStandardMaterial roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.35, 0.6, 3]} />
        <meshStandardMaterial roughness={0.6} />
      </mesh>
    </>
  );
}

function WaveGuide({ time, amplitude, frequency }: { time: number; amplitude: number; frequency: number }) {
  const points: [number, number, number][] = [];
  const amp = Math.min(1.2, Math.max(0.15, amplitude));
  for (let i = -24; i <= 24; i += 1) {
    const x = i * 0.12;
    const y = 0.7 + amp * Math.sin((i / 24) * Math.PI * 2 * Math.max(0.5, frequency) - time * frequency * 2);
    points.push([x, y, 0]);
  }
  return <Line points={points} color="#a78bfa" lineWidth={2} />;
}

export default function GenericPhysicsObject() {
  const groupRef = useRef<Group>(null);
  const primaryRef = useRef<Object3D>(null);
  const secondaryRef = useRef<Mesh>(null);
  const simulationRef = useRef<ReturnType<typeof createGenericSimulation> | null>(null);
  const accumulatorRef = useRef(0);
  const latestPrimaryRef = useRef<PhysicsObjectState | undefined>(undefined);
  const latestSecondaryRef = useRef<PhysicsObjectState | undefined>(undefined);

  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const genericConfig = useUIStore((state) => state.genericConfig);
  const simulationRunning = useUIStore((state) => state.simulationRunning);
  const resetKey = useUIStore((state) => state.resetKey);
  const replayKey = useUIStore((state) => state.replayKey);
  const completeSimulation = useUIStore((state) => state.completeSimulation);
  const pauseSimulation = useUIStore((state) => state.pauseSimulation);
  const setSimulationError = useUIStore((state) => state.setSimulationError);
  const setSimulationInitializing = useUIStore((state) => state.setSimulationInitializing);

  useEffect(() => {
    if (!isGenericExperiment(selectedExperiment)) return;
    let cancelled = false;
    setSimulationInitializing(true);

    const setup = async () => {
      try {
        const simulation = createGenericSimulation(selectedExperiment, genericConfig);
        await simulation.initialize();
        if (cancelled) {
          simulation.clearState();
          simulation.physics.dispose();
          return;
        }
        simulationRef.current = simulation;
        accumulatorRef.current = 0;
        setSimulationError(null);
      } catch (error) {
        console.error("Generic physics simulation initialization error:", error);
        if (!cancelled) {
          setSimulationError("Unable to initialize this experiment. Check the parameters and try again.");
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
      latestPrimaryRef.current = undefined;
      latestSecondaryRef.current = undefined;
    };
  }, [selectedExperiment, genericConfig, resetKey, replayKey, pauseSimulation, setSimulationError, setSimulationInitializing]);

  useFrame((_, delta) => {
    const simulation = simulationRef.current;
    if (!simulation) return;

    if (simulation.getLifecycle() === "COMPLETED") {
      completeSimulation();
      return;
    }

    if (simulationRunning) {
      simulation.run();
      const fixedTimeStep = 1 / 60;
      accumulatorRef.current += Math.min(delta, 0.1);
      let steps = 0;
      while (accumulatorRef.current >= fixedTimeStep && steps < 5) {
        simulation.update();
        accumulatorRef.current -= fixedTimeStep;
        steps += 1;
        if (simulation.getLifecycle() === "COMPLETED") break;
      }
      if (steps >= 5) accumulatorRef.current = 0;
    } else if (simulation.getLifecycle() === "RUNNING") {
      simulation.pause();
      accumulatorRef.current = 0;
    }

    latestPrimaryRef.current = simulation.getState() ?? undefined;
    latestSecondaryRef.current = simulation.physics.getObjectState("secondary_body");

    const primary = primaryRef.current;
    const secondary = secondaryRef.current;
    if (primary) {
      const state = latestPrimaryRef.current;
      if (state) {
        const position = worldPosition(state);
        primary.position.set(...position);
        primary.quaternion.set(state.rotation.x, state.rotation.y, state.rotation.z, state.rotation.w);
      }
    }
    if (secondary) {
      const state = latestSecondaryRef.current;
      if (state) secondary.position.set(...worldPosition(state));
    }

    if (simulation.getLifecycle() === "COMPLETED") completeSimulation();
  });

  if (!isGenericExperiment(selectedExperiment)) return null;

  const state = latestPrimaryRef.current;
  const time = state?.simulationTime ?? 0;
  const radius = Number(genericConfig.radius ?? 5) * SCALE;
  const angle = Number(genericConfig.angle ?? 30);
  const inclineLength = Number(genericConfig.length ?? 10);
  const amplitude = Number(genericConfig.amplitude ?? 0.5);
  const frequency = Number(genericConfig.frequency ?? 2);
  const isCollision = selectedExperiment.includes("collision");

  return (
    <group ref={groupRef}>
      {selectedExperiment === "uniform_circular_motion" && <CircularPath radius={radius} />}
      {(selectedExperiment === "frictionless_incline" || selectedExperiment === "incline_with_friction" || selectedExperiment === "critical_angle" || selectedExperiment === "inclined_plane") && <InclineVisual angle={angle} length={inclineLength} />}
      {(selectedExperiment === "simple_pendulum") && <PendulumVisual position={worldPosition(state)} />}
      {(selectedExperiment === "spring_potential" || selectedExperiment === "spring_mass_oscillator" || selectedExperiment === "damped_oscillation") && <SpringVisual extension={Number(genericConfig.displacement ?? state?.position.x ?? 0)} />}
      {(selectedExperiment === "ball_vs_wall") && <WallVisual />}
      {(selectedExperiment === "lever_experiment" || selectedExperiment === "torque_and_balance") && <LeverVisual />}
      {selectedExperiment === "wave_motion" && <WaveGuide time={time} amplitude={amplitude} frequency={frequency} />}

      {selectedExperiment === "rotational_motion" ? (
        <group ref={primaryRef as React.RefObject<Group>} position={[0, GROUND_Y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.7, 0.7, 0.12, 32]} />
            <meshStandardMaterial roughness={0.3} metalness={0.4} color="#2563eb" />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[1.3, 0.08, 0.02]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[0.08, 1.3, 0.02]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.04, 16]} />
            <meshStandardMaterial color="#ef4444" metalness={0.6} />
          </mesh>
        </group>
      ) : (
        <mesh ref={primaryRef as React.RefObject<Mesh>} position={[0, GROUND_Y, 0]}>
          <sphereGeometry args={[0.24, 24, 24]} />
          <meshStandardMaterial roughness={0.22} metalness={0.18} />
        </mesh>
      )}

      {isCollision && <mesh ref={secondaryRef} position={[0, GROUND_Y, 0]}>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial roughness={0.22} metalness={0.18} />
      </mesh>}

    </group>
  );
}
