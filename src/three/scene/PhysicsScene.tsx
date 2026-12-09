import { useEffect, useMemo, useRef, type ComponentRef } from "react";
import { Grid, OrbitControls } from "@react-three/drei";

import Projectile from "../objects/Projectile";
import Trajectory from "../objects/Trajectory";
import VelocityVector from "../objects/VelocityVector";
import LaunchAngle from "../objects/LaunchAngle";
import LaunchPlatform from "../objects/LaunchPlatform";
import LaunchMarker from "../objects/LaunchMarker";
import LandingMarker from "../objects/LandingMarker";

import MeasurementMarkers from "../objects/MeasurementMarkers";
import GenericPhysicsObject from "../objects/GenericPhysicsObject";
import { isGenericExperiment } from "../constants/genericExperiments";
import { useUIStore } from "../../stores/uiStore";
import { calculateSceneFraming } from "../utils/sceneFraming";

function Ground({
  lightTheme,
  size,
}: {
  lightTheme: boolean;
  size: number;
}) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.02, 0]}
    >
      <planeGeometry args={[size, size]} />

      <meshStandardMaterial
        color={
          lightTheme
            ? "#e2e8f0"
            : "#162236"
        }
        roughness={0.9}
        metalness={0.05}
      />
    </mesh>
  );
}

function AxisLines({
  lightTheme,
  size,
}: {
  lightTheme: boolean;
  size: number;
}) {
  const axisColor = lightTheme
    ? 0x64748b
    : 0x64748b;

  return (
    <>
      {/* X axis */}
      <mesh position={[size / 2, 0.01, 0]}>
        <boxGeometry
          args={[size, 0.015, 0.015]}
        />

        <meshBasicMaterial
          color={axisColor}
        />
      </mesh>

      {/* Y axis */}
      <mesh position={[0, size / 2, 0]}>
        <boxGeometry
          args={[0.015, size, 0.015]}
        />

        <meshBasicMaterial
          color={axisColor}
        />
      </mesh>
    </>
  );
}

export default function PhysicsScene() {
  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const genericConfig = useUIStore((state) => state.genericConfig);
  const theme = useUIStore((state) => state.theme);
  const cameraResetKey = useUIStore((state) => state.cameraResetKey);

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const framing = useMemo(
    () => calculateSceneFraming(selectedExperiment, genericConfig),
    [selectedExperiment, genericConfig],
  );

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.object.position.set(
        framing.cameraPosition[0],
        framing.cameraPosition[1],
        framing.cameraPosition[2],
      );
      controlsRef.current.target.set(
        framing.target[0],
        framing.target[1],
        framing.target[2],
      );
      controlsRef.current.update();
    }
  }, [cameraResetKey, framing]);

  const lightTheme = theme === "light";

  return (
    <>
      {/* =================================================
          LIGHTING
          ================================================= */}

      <ambientLight
        intensity={
          lightTheme
            ? 0.85
            : 0.55
        }
      />

      <directionalLight
        position={[5, 10, 5]}
        intensity={
          lightTheme
            ? 1.2
            : 1
        }
      />

      <directionalLight
        position={[-5, 6, -4]}
        intensity={
          lightTheme
            ? 0.55
            : 0.35
        }
      />

      {/* =================================================
          ENVIRONMENT
          ================================================= */}

      <group scale={framing.scaleFactor}>
        <Ground lightTheme={lightTheme} size={framing.gridSize * 1.25} />

        <Grid
          args={[framing.gridSize, framing.gridSize]}
          cellSize={1}
          cellThickness={lightTheme ? 0.65 : 0.8}
          cellColor={lightTheme ? "#b7c4d2" : "#315579"}
          sectionSize={5}
          sectionThickness={lightTheme ? 1.1 : 1.4}
          sectionColor={lightTheme ? "#708399" : "#3b82c4"}
          fadeDistance={framing.gridSize * 0.7}
          fadeStrength={lightTheme ? 0.55 : 0.8}
        />

        <AxisLines lightTheme={lightTheme} size={framing.gridSize} />

        {!isGenericExperiment(selectedExperiment) && (
          <>
            <LaunchPlatform />
            <LaunchMarker />
            <LandingMarker />
            <MeasurementMarkers />
          </>
        )}

        {isGenericExperiment(selectedExperiment) ? (
          <GenericPhysicsObject />
        ) : (
          <>
            <Trajectory />
            <Projectile />
            <VelocityVector />
            <LaunchAngle />
          </>
        )}
      </group>

      {/* =================================================
          CAMERA
          ================================================= */}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={3}
        minPolarAngle={0.05}
        maxPolarAngle={Math.PI / 2 + 0.05}
        target={framing.target}
        maxDistance={framing.maxCameraDistance}
      />
    </>
  );
}