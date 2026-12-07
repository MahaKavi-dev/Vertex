import { useUIStore } from "../../stores/uiStore";

export default function LaunchMarker() {
  const initialHeight = useUIStore((state) => {
    const height = state.genericConfig.initialHeight;
    return typeof height === "number" && Number.isFinite(height) ? height : 0;
  });

  const scale = 0.08;
  const yPosition = 0.3 + initialHeight * scale + 0.005;

  return (
    <group position={[0, yPosition, 0]}>
      {/* Base marker on platform surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.22, 32]} />
        <meshBasicMaterial color="#22c55e" />
      </mesh>

      {/* Center point */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.04, 24]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>
    </group>
  );
}