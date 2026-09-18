import { Line } from "@react-three/drei";
import { useUIStore } from "../../stores/uiStore";

export default function LaunchAngle() {
  const angle = useUIStore(
    (state) => state.projectileConfig.launchAngle
  );
  const initialHeight = useUIStore(
    (state) => state.projectileConfig.initialHeight
  );

  const scale = 0.08;
  const yLaunch = 0.3 + (initialHeight + 0.18) * scale;
  const length = 1.2;
  const radians = (angle * Math.PI) / 180;

  const endX = Math.cos(radians) * length;
  const endY = Math.sin(radians) * length;

  return (
    <Line
      points={[
        [0, yLaunch, 0],
        [endX, yLaunch + endY, 0],
      ]}
      color="#f59e0b"
      lineWidth={2}
    />
  );
}