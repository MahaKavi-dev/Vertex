import { Html, Line } from "@react-three/drei";

import { useUIStore } from "../../stores/uiStore";
import { getProjectileMeasurements } from "../utils/projectileMeasurements";

export default function RangeMeasurement() {
  const config = useUIStore(
    (state) => state.projectileConfig
  );

  const theme = useUIStore(
    (state) => state.theme
  );

  const measurements =
    getProjectileMeasurements(config);

  const range =
    measurements.range * 0.08;

  const groundY = 0.3;

  const lightTheme = theme === "light";

  return (
    <group>
      <Line
        points={[
          [0, groundY, 0],
          [range, groundY, 0],
        ]}
        color="#22c55e"
        lineWidth={1.5}
        dashed
        dashSize={0.08}
        gapSize={0.06}
      />

      <mesh
        position={[
          0,
          groundY,
          0,
        ]}
      >
        <sphereGeometry
          args={[0.04, 16, 16]}
        />

        <meshBasicMaterial
          color="#22c55e"
        />
      </mesh>

      <mesh
        position={[
          range,
          groundY,
          0,
        ]}
      >
        <sphereGeometry
          args={[0.04, 16, 16]}
        />

        <meshBasicMaterial
          color="#22c55e"
        />
      </mesh>

      <Html
        position={[
          range / 2,
          groundY + 0.18,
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
              ? "1px solid #86d6a3"
              : "1px solid rgba(34, 197, 94, 0.45)",

            color: lightTheme
              ? "#15803d"
              : "#4ade80",

            fontSize: "9px",
            fontWeight: 600,
            letterSpacing: "0.3px",

            boxShadow: lightTheme
              ? "0 3px 12px rgba(15, 23, 42, 0.12)"
              : "0 4px 12px rgba(0,0,0,0.25)",
          }}
        >
          RANGE&nbsp;&nbsp;
          {measurements.range.toFixed(
            2
          )}{" "}
          m
        </div>
      </Html>
    </group>
  );
}