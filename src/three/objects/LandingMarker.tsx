import { useUIStore } from "../../stores/uiStore";
import { getDemoTrajectory } from "../utils/projectileDemo";

export default function LandingMarker() {
  const config = useUIStore(
    (state) => state.projectileConfig
  );

  const points = getDemoTrajectory(config);

  if (points.length === 0) {
    return null;
  }

  const lastPoint = points[points.length - 1];

  return (
    <group
      position={[
        lastPoint[0],
        0.05,
        lastPoint[2],
      ]}
    >
      {/* Landing ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.22, 32]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* Center point */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.04, 24]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>
    </group>
  );
}