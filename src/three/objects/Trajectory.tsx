import { Line } from "@react-three/drei";
import { useUIStore } from "../../stores/uiStore";
import { getDemoTrajectory } from "../utils/projectileDemo";

export default function Trajectory() {
  const config = useUIStore(
    (state) => state.projectileConfig
  );

  const points = getDemoTrajectory(config);

  return (
    <Line
      points={points}
      color="#3b82f6"
      lineWidth={2}
    />
  );
}