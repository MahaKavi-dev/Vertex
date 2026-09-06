import { Html, Line } from "@react-three/drei";

import { useUIStore } from "../../stores/uiStore";
import { getProjectileMeasurements } from "../utils/projectileMeasurements";

export default function HeightMeasurement() {
  const config = useUIStore(
    (state) => state.projectileConfig
  );

  const theme = useUIStore(
    (state) => state.theme
  );

  const measurements =
    getProjectileMeasurements(config);

  const scale = 0.08;

  const groundY = 0.3;

  const heightY =
    groundY +
    measurements.maximumHeight * scale;

  const lightTheme = theme === "light";

  return (
    <group>
      <Line
        points={[
          [0, groundY, 0],
          [0, heightY, 0],
        ]}
        color="#f59e0b"
        lineWidth={1.5}
        dashed
        dashSize={0.08}
        gapSize={0.06}
      />

      <mesh position={[0, heightY, 0]}>
        <sphereGeometry
          args={[0.045, 16, 16]}
        />

        <meshBasicMaterial
          color="#f59e0b"
        />
      </mesh>

      <Html
        position={[
          0.15,
          heightY,
          0,
        ]}
        center
        distanceFactor={8}
        style={{
          pointerEvents: "none",
          whiteSpace: "nowrap",
        }}
      >
        <div
          style={{
            padding: "5px 8px",
            borderRadius: "5px",

            background: lightTheme
              ? "rgba(255, 255, 255, 0.96)"
              : "rgba(15, 23, 42, 0.94)",

            border: lightTheme
              ? "1px solid #f1c56b"
              : "1px solid rgba(245, 158, 11, 0.45)",

            color: lightTheme
              ? "#a16207"
              : "#fbbf24",

            fontSize: "9px",
            fontWeight: 600,
            letterSpacing: "0.3px",

            boxShadow: lightTheme
              ? "0 3px 12px rgba(15, 23, 42, 0.12)"
              : "0 4px 12px rgba(0,0,0,0.25)",
          }}
        >
          MAX HEIGHT&nbsp;&nbsp;
          {measurements.maximumHeight.toFixed(
            2
          )}{" "}
          m
        </div>
      </Html>
    </group>
  );
}