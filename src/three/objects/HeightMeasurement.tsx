import { useMemo } from "react";
import { Html } from "@react-three/drei";

import { useUIStore } from "../../stores/uiStore";
import { calculateProjectileMeasurements } from "../../modules/physics/calculations/projectileMotion";

export default function HeightMeasurement() {
  const config = useUIStore((state) => state.projectileConfig);
  const theme = useUIStore((state) => state.theme);

  const measurements = useMemo(
    () => calculateProjectileMeasurements(config),
    [config]
  );

  const height = measurements.maximum_height;

  return (
    <Html
      position={[0, 0.3 + height * 0.08, 0]}
      center
      distanceFactor={8}
    >
      <div
        style={{
          padding: "4px 7px",
          borderRadius: "4px",
          background:
            theme === "light"
              ? "rgba(255,255,255,0.9)"
              : "rgba(15,23,42,0.9)",
          border:
            theme === "light"
              ? "1px solid #cbd5e1"
              : "1px solid #334155",
          color:
            theme === "light"
              ? "#334155"
              : "#cbd5e1",
          fontSize: "9px",
          whiteSpace: "nowrap",
          pointerEvents: "none",
        }}
      >
        Height: {height.toFixed(2)} m
      </div>
    </Html>
  );
}