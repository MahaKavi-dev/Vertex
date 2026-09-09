import { Line } from "@react-three/drei";
import { useUIStore } from "../../stores/uiStore";

const SCALE = 0.08;

export default function Trajectory() {
  const simulationSnapshots = useUIStore(
    (state) => state.simulationSnapshots
  );

  const points = simulationSnapshots.map(
    (snapshot) =>
      [
        snapshot.position.x * SCALE,
        0.3 + snapshot.position.y * SCALE,
        snapshot.position.z * SCALE,
      ] as [number, number, number]
  );

  if (points.length < 2) {
    return null;
  }

  return (
    <Line
      points={points}
      color="#3b82f6"
      lineWidth={2}
    />
  );
}