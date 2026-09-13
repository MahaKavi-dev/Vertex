import { Html, Line } from "@react-three/drei";
import { useUIStore } from "../../stores/uiStore";
import {
  findMaxHeightSnapshot,
  findLandingSnapshot,
  SCALE,
  GROUND_Y,
} from "../utils/measurementMapping";

export default function MeasurementMarkers() {
  const theme = useUIStore((state) => state.theme);
  const snapshots = useUIStore((state) => state.simulationSnapshots);
  const measurements = useUIStore((state) => state.simulationMeasurements);
  const isCompleted = useUIStore((state) => state.simulationCompleted);

  if (!snapshots || snapshots.length === 0) {
    return null;
  }

  const heightMeasurement = measurements.find((m) => m.id === "maximum_height");
  const rangeMeasurement = measurements.find((m) => m.id === "maximum_range");

  const heightVal = heightMeasurement?.value;
  const rangeVal = rangeMeasurement?.value;

  const maxHeightSnapshot = findMaxHeightSnapshot(snapshots, heightVal);
  const landingSnapshot =
    isCompleted || rangeVal !== undefined ? findLandingSnapshot(snapshots, rangeVal) : null;

  const isLight = theme === "light";
  const bgStyle = isLight ? "rgba(255, 255, 255, 0.92)" : "rgba(15, 23, 42, 0.92)";
  const textStyle = isLight ? "#1e293b" : "#f8fafc";

  return (
    <group>
      {/* MAXIMUM HEIGHT MARKER */}
      {maxHeightSnapshot && (
        <group
          position={[
            maxHeightSnapshot.position.x * SCALE,
            GROUND_Y + maxHeightSnapshot.position.y * SCALE,
            maxHeightSnapshot.position.z * SCALE,
          ]}
        >
          {/* Peak point indicator dot */}
          <mesh>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.5} />
          </mesh>

          {/* Vertical guide line toward ground */}
          <Line
            points={[
              [0, 0, 0],
              [0, -(maxHeightSnapshot.position.y * SCALE), 0],
            ]}
            color="#3b82f6"
            lineWidth={1.5}
            dashed
            dashScale={10}
            dashSize={0.1}
            gapSize={0.05}
          />

          {/* 3D Label */}
          <Html position={[0, 0.25, 0]} center distanceFactor={8}>
            <div
              style={{
                padding: "3px 7px",
                borderRadius: "4px",
                background: bgStyle,
                border: "1px solid #3b82f6",
                color: textStyle,
                fontSize: "9px",
                fontWeight: 600,
                whiteSpace: "nowrap",
                pointerEvents: "none",
                boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
              }}
            >
              Max Height: {heightVal !== undefined ? heightVal.toFixed(2) : maxHeightSnapshot.position.y.toFixed(2)} m
            </div>
          </Html>
        </group>
      )}

      {/* MAXIMUM RANGE MARKER */}
      {landingSnapshot && (
        <group
          position={[
            landingSnapshot.position.x * SCALE,
            GROUND_Y + landingSnapshot.position.y * SCALE,
            landingSnapshot.position.z * SCALE,
          ]}
        >
          {/* Landing point indicator dot */}
          <mesh>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
          </mesh>

          {/* 3D Label */}
          <Html position={[0, 0.25, 0]} center distanceFactor={8}>
            <div
              style={{
                padding: "3px 7px",
                borderRadius: "4px",
                background: bgStyle,
                border: "1px solid #ef4444",
                color: textStyle,
                fontSize: "9px",
                fontWeight: 600,
                whiteSpace: "nowrap",
                pointerEvents: "none",
                boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
              }}
            >
              Range: {rangeVal !== undefined ? rangeVal.toFixed(2) : landingSnapshot.position.x.toFixed(2)} m
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}
