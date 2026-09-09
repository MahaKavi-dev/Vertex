import { Html } from "@react-three/drei";

import { useUIStore } from "../../stores/uiStore";

export default function HeightMeasurement() {
  const theme = useUIStore(
    (state) => state.theme
  );

  const measurements = useUIStore(
    (state) => state.simulationMeasurements
  );

  const heightMeasurement =
    measurements.find(
      (measurement) =>
        measurement.id === "maximum_height"
    );

  const height =
    heightMeasurement?.value;

  if (height === undefined) {
    return null;
  }

  return (
    <Html
      position={[
        0,
        0.3 + height * 0.08,
        0,
      ]}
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