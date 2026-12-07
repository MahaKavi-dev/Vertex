import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import type { Group, Mesh, Object3D } from "three";
import { useUIStore } from "../../stores/uiStore";
import { createGenericSimulation } from "../physics/PhysicsSimulation";
import type { PhysicsObjectState, Vector3 } from "../../physics/types";
import { isGenericExperiment } from "../constants/genericExperiments";

const SCALE = 0.08;
const GROUND_Y = 0.3;

function worldPosition(target: PhysicsObjectState | Vector3 | undefined) {
  if (!target) return [0, GROUND_Y, 0] as const;
  const pos = "position" in target ? target.position : target;
  return [
    pos.x * SCALE,
    GROUND_Y + pos.y * SCALE,
    pos.z * SCALE,
  ] as const;
}

function SpringVisual({ initialExtension = 0, bobRef }: { initialExtension?: number; bobRef?: React.RefObject<Object3D | null> }) {
  const lineRef = useRef<{ geometry?: { setPositions?: (positions: number[]) => void } }>(null);
  const points: [number, number, number][] = [];

  for (let index = 0; index <= 96; index += 1) {
    const progress = index / 96;
    const angle = progress * Math.PI * 2 * 9;
    points.push([
      -1.3 + progress * 1.3,
      0.35 + Math.cos(angle) * 0.12,
      Math.sin(angle) * 0.12,
    ]);
  }

  useFrame(() => {
    if (lineRef.current?.geometry?.setPositions) {
      const endX = bobRef?.current?.position.x ?? Math.min(1, initialExtension * SCALE);
      const extension = Math.max(0.75, Math.min(2.3, endX + 1.3));
      const positions: number[] = [];

      for (let index = 0; index <= 96; index += 1) {
        const progress = index / 96;
        const angle = progress * Math.PI * 2 * 9;
        positions.push(
          -1.3 + progress * extension,
          0.35 + Math.cos(angle) * 0.12,
          Math.sin(angle) * 0.12,
        );
      }

      lineRef.current.geometry.setPositions(positions);
    }
  });

  return (
    <>
      <mesh position={[-1.38, 0.35, 0]}>
        <boxGeometry args={[0.08, 0.45, 0.45]} />
        <meshStandardMaterial color="#64748b" metalness={0.45} />
      </mesh>
      <Line ref={lineRef as never} points={points} color="#cbd5e1" lineWidth={3} />
    </>
  );
}

function PendulumVisual({ bobRef }: { bobRef: React.RefObject<Object3D | null> }) {
  const pivotWorld: [number, number, number] = [0, GROUND_Y + 3 * SCALE, 0];
  const lineRef = useRef<{ geometry?: { setPositions?: (positions: number[]) => void } }>(null);

  useFrame(() => {
    if (lineRef.current?.geometry?.setPositions && bobRef.current) {
      const bobPos = bobRef.current.position;
      lineRef.current.geometry.setPositions([
        pivotWorld[0], pivotWorld[1], pivotWorld[2],
        bobPos.x, bobPos.y, bobPos.z,
      ]);
    }
  });

  return (
    <>
      <mesh position={pivotWorld}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial roughness={0.25} metalness={0.6} color="#64748b" />
      </mesh>
      <Line
        ref={lineRef as never}
        points={[pivotWorld, [0, GROUND_Y, 0]]}
        color="#60a5fa"
        lineWidth={2.5}
      />
    </>
  );
}

function CircularPath({ radius }: { radius: number }) {
  const centerWorld = worldPosition({ x: 0, y: 1, z: 0 });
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
  const midX = -0.5 * length + 0.5 * length * Math.cos(rad);
  const midY = 0.5 * length * Math.sin(rad);
  const midWorld = worldPosition({ x: midX, y: midY, z: 0 });
  const footWorld = worldPosition({
    x: -0.5 * length + length * Math.cos(rad),
    y: 0,
    z: 0,
  });
  const rampThickness = 0.06;

  return (
    <>
      <mesh position={[midWorld[0], midWorld[1] - rampThickness / 2, 0]} rotation={[0, 0, -rad]}>
        <boxGeometry args={[lenWorld, rampThickness, 1.5 * SCALE]} />
        <meshStandardMaterial roughness={0.75} metalness={0.1} color="#64748b" />
      </mesh>
      <Line
        points={[
          [footWorld[0], footWorld[1] + 0.03, footWorld[2]],
          [footWorld[0] - 0.6 * SCALE, footWorld[1] + 0.03, footWorld[2]],
          [
            footWorld[0] - 0.6 * Math.cos(rad) * SCALE,
            footWorld[1] + 0.6 * Math.sin(rad) * SCALE + 0.03,
            footWorld[2],
          ],
        ]}
        color="#fbbf24"
        lineWidth={2}
      />
    </>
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

function LeverVisual({
  leftArm,
  rightArm,
  leftMass,
  rightMass,
}: {
  leftArm: number;
  rightArm: number;
  leftMass: number;
  rightMass: number;
}) {
  const beamLength = Math.max(leftArm, rightArm, 0.2) * SCALE;
  const leftPosition = -leftArm * SCALE;
  const rightPosition = rightArm * SCALE;
  return (
    <>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[beamLength * 2, 0.12, 0.18]} />
        <meshStandardMaterial roughness={0.6} />
      </mesh>
      <mesh position={[leftPosition, 0.2, 0]}>
        <sphereGeometry args={[Math.max(0.13, Math.min(0.32, 0.13 + leftMass * 0.002)), 20, 20]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.25} />
      </mesh>
      <mesh position={[rightPosition, 0.2, 0]}>
        <sphereGeometry args={[Math.max(0.13, Math.min(0.32, 0.13 + rightMass * 0.002)), 20, 20]} />
        <meshStandardMaterial color="#f97316" roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.28, 0]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.35, 0.6, 3]} />
        <meshStandardMaterial roughness={0.6} />
      </mesh>
    </>
  );
}

function WorkForceVisual({ angle }: { angle: number }) {
  return (
    <group position={[-0.65, 0.85, 0]} rotation={[0, 0, (angle * Math.PI) / 180]}>
      <mesh position={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.8, 10]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>
      <mesh position={[0.88, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.11, 0.22, 12]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>
    </group>
  );
}

function PotentialEnergyVisual({ angle, length }: { angle: number; length: number }) {
  return <InclineVisual angle={angle} length={length} />;
}

function WaveGuide({ getSamples }: { getSamples: () => Array<{ x: number; displacement: number }> }) {
  const lineRef = useRef<{ geometry?: { setPositions?: (positions: number[]) => void } }>(null);
  useFrame(() => {
    if (lineRef.current?.geometry?.setPositions) {
      const positions = getSamples().map(({ x, displacement }) => [
        x * SCALE,
        GROUND_Y + (0.7 + displacement) * SCALE,
        0,
      ]).flat();
      if (positions.length >= 6) lineRef.current.geometry.setPositions(positions);
    }
  });

  return <Line ref={lineRef as never} points={[[0, GROUND_Y, 0], [0.01, GROUND_Y, 0]]} color="#a78bfa" lineWidth={2} />;
}

export default function GenericPhysicsObject() {
  const groupRef = useRef<Group>(null);
  const primaryRef = useRef<Object3D>(null);
  const secondaryRef = useRef<Mesh>(null);
  const simulationRef = useRef<ReturnType<typeof createGenericSimulation> | null>(null);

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
      simulation.advance(delta);
    } else if (simulation.getLifecycle() === "RUNNING") {
      simulation.pause();
    }

    const primaryState = simulation.getState() ?? undefined;
    const secondaryState = simulation.physics.getObjectState("secondary_body");

    const primary = primaryRef.current;
    const secondary = secondaryRef.current;
    if (primary && primaryState) {
      const position = worldPosition(primaryState);
      primary.position.set(...position);
      primary.quaternion.set(primaryState.rotation.x, primaryState.rotation.y, primaryState.rotation.z, primaryState.rotation.w);
    }
    if (secondary && secondaryState) {
      secondary.position.set(...worldPosition(secondaryState));
    }

    if (simulation.getLifecycle() === "COMPLETED") completeSimulation();
  });

  if (!isGenericExperiment(selectedExperiment)) return null;

  const radius = Number(genericConfig.radius ?? 5) * SCALE;
  const angle = Number(genericConfig.angle ?? 30);
  const inclineLength = Number(genericConfig.length ?? 10);
  const potentialAngle = Number(genericConfig.angle ?? 30);
  const potentialLength = Number(genericConfig.length ?? 10);
  const isCollision =
    selectedExperiment === "elastic_collision" ||
    selectedExperiment === "inelastic_collision";

  return (
    <group ref={groupRef}>
      {selectedExperiment === "uniform_circular_motion" && <CircularPath radius={radius} />}
      {(selectedExperiment === "frictionless_incline" || selectedExperiment === "incline_with_friction" || selectedExperiment === "critical_angle" || selectedExperiment === "inclined_plane") && <InclineVisual angle={angle} length={inclineLength} />}
      {(selectedExperiment === "simple_pendulum") && <PendulumVisual bobRef={primaryRef} />}
      {(selectedExperiment === "spring_potential" || selectedExperiment === "spring_mass_oscillator" || selectedExperiment === "damped_oscillation") && (
        <SpringVisual
          initialExtension={Number(genericConfig.amplitude ?? genericConfig.initialDisplacement ?? genericConfig.displacement ?? 0)}
          bobRef={primaryRef}
        />
      )}
      {(selectedExperiment === "ball_vs_wall") && <WallVisual />}
      {selectedExperiment === "work_done" && <WorkForceVisual angle={Number(genericConfig.angle ?? 0)} />}
      {selectedExperiment === "potential_to_kinetic" && <PotentialEnergyVisual angle={potentialAngle} length={potentialLength} />}
      {selectedExperiment === "wave_motion" && <WaveGuide getSamples={() => simulationRef.current?.getWaveSamples() ?? []} />}

      {selectedExperiment === "rotational_motion" ? (
        <group
          ref={primaryRef as React.RefObject<Group>}
          position={[0, GROUND_Y, 0]}
        >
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
      ) : selectedExperiment === "lever_experiment" || selectedExperiment === "torque_and_balance" ? (
        <group ref={primaryRef as React.RefObject<Group>} position={[0, GROUND_Y, 0]}>
          <LeverVisual
            leftArm={Number(genericConfig.distance1 ?? genericConfig.loadArm ?? 1)}
            rightArm={Number(genericConfig.distance2 ?? genericConfig.effortArm ?? 1)}
            leftMass={Number(genericConfig.mass1 ?? genericConfig.loadForce ?? 1)}
            rightMass={Number(genericConfig.mass2 ?? genericConfig.effortForce ?? 1)}
          />
        </group>
      ) : (
        <mesh ref={primaryRef as React.RefObject<Mesh>} position={[0, GROUND_Y, 0]}>
          <sphereGeometry args={[0.24, 24, 24]} />
          <meshStandardMaterial
            color={isCollision ? "#3b82f6" : "#f59e0b"}
            roughness={0.22}
            metalness={0.18}
          />
        </mesh>
      )}

      {isCollision && (
        <mesh ref={secondaryRef} position={[0, GROUND_Y, 0]}>
          <sphereGeometry args={[0.24, 24, 24]} />
          <meshStandardMaterial color="#f97316" roughness={0.22} metalness={0.18} />
        </mesh>
      )}

    </group>
  );
}
