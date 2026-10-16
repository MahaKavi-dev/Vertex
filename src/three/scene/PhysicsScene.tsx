import { useEffect, useRef, type ComponentRef } from "react";
import { Grid, OrbitControls } from "@react-three/drei";

import Projectile from "../objects/Projectile";
import Trajectory from "../objects/Trajectory";
import VelocityVector from "../objects/VelocityVector";
import LaunchAngle from "../objects/LaunchAngle";
import LaunchPlatform from "../objects/LaunchPlatform";
import LaunchMarker from "../objects/LaunchMarker";
import LandingMarker from "../objects/LandingMarker";

import MeasurementMarkers from "../objects/MeasurementMarkers";
import { DEFAULT_CAMERA_POSITION, DEFAULT_CAMERA_TARGET } from "../constants/camera";
import GenericPhysicsObject from "../objects/GenericPhysicsObject";
import { isGenericExperiment } from "../constants/genericExperiments";
import { useUIStore } from "../../stores/uiStore";

function Ground({
  lightTheme,
}: {
  lightTheme: boolean;
}) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.02, 0]}
    >
      <planeGeometry args={[30, 30]} />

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
}: {
  lightTheme: boolean;
}) {
  const axisColor = lightTheme
    ? 0x64748b
    : 0x64748b;

  return (
    <>
      {/* X axis */}
      <mesh position={[4, 0.01, 0]}>
        <boxGeometry
          args={[8, 0.015, 0.015]}
        />

        <meshBasicMaterial
          color={axisColor}
        />
      </mesh>

      {/* Y axis */}
      <mesh position={[0, 2, 0]}>
        <boxGeometry
          args={[0.015, 4, 0.015]}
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
  const theme = useUIStore((state) => state.theme);
  const cameraResetKey = useUIStore((state) => state.cameraResetKey);

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);

  useEffect(() => {
    if (cameraResetKey > 0 && controlsRef.current) {
      controlsRef.current.object.position.set(
        DEFAULT_CAMERA_POSITION[0],
        DEFAULT_CAMERA_POSITION[1],
        DEFAULT_CAMERA_POSITION[2]
      );
      controlsRef.current.target.set(
        DEFAULT_CAMERA_TARGET[0],
        DEFAULT_CAMERA_TARGET[1],
        DEFAULT_CAMERA_TARGET[2]
      );
      controlsRef.current.update();
    }
  }, [cameraResetKey]);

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

      <Ground
        lightTheme={lightTheme}
      />

      <Grid
        args={[30, 30]}
        cellSize={1}
        cellThickness={
          lightTheme
            ? 0.65
            : 0.8
        }
        cellColor={
          lightTheme
            ? "#b7c4d2"
            : "#315579"
        }
        sectionSize={5}
        sectionThickness={
          lightTheme
            ? 1.1
            : 1.4
        }
        sectionColor={
          lightTheme
            ? "#708399"
            : "#3b82c4"
        }
        fadeDistance={35}
        fadeStrength={
          lightTheme
            ? 0.55
            : 0.8
        }
      />

      <AxisLines
        lightTheme={lightTheme}
      />

      {/* =================================================
          SIMULATION
          ================================================= */}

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

      {/* =================================================
          CAMERA
          ================================================= */}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={3}
        maxDistance={35}
        minPolarAngle={0.05}
        maxPolarAngle={Math.PI / 2 + 0.05}
        target={DEFAULT_CAMERA_TARGET}
      />
    </>
  );
}