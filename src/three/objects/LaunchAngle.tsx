import { Line } from "@react-three/drei";
import { useUIStore } from "../../stores/uiStore";

export default function LaunchAngle() {
  const angle = useUIStore(
    (state) => state.projectileConfig.launchAngle
  );

  const length = 1.2;
  const radians = (angle * Math.PI) / 180;

  const endX = Math.cos(radians) * length;
  const endY = Math.sin(radians) * length;

  return (
    <Line
      points={[
        [0, 1, 0],
        [endX, 1 + endY, 0],
      ]}
      color="#f59e0b"
      lineWidth={2}
    />
  );
}