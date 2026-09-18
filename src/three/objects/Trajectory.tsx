import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { useUIStore } from "../../stores/uiStore";

const SCALE = 0.08;
const GROUND_Y = 0.3;

export default function Trajectory() {
  const simulationSnapshots = useUIStore(
    (state) => state.simulationSnapshots
  );

  const points = useMemo(() => {
    return simulationSnapshots.map(
      (snapshot) =>
        [
          snapshot.position.x * SCALE,
          GROUND_Y + snapshot.position.y * SCALE,
          snapshot.position.z * SCALE,
        ] as [number, number, number]
    );
  }, [simulationSnapshots]);

  if (points.length < 2) {
    return null;
  }

  return (
    <Line
      points={points}
      color="#1687ff"
      lineWidth={4}
      dashed
      dashScale={5}
      dashSize={0.22}
      gapSize={0.16}
    />
  );
}