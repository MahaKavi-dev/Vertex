import { useUIStore } from "../../stores/uiStore";

export default function LandingMarker() {
  const isCompleted = useUIStore((state) => state.simulationCompleted);
  const snapshots = useUIStore((state) => state.simulationSnapshots);

  if (!isCompleted || !snapshots || snapshots.length === 0) {
    return null;
  }

  const lastSnapshot = snapshots[snapshots.length - 1];
  const scale = 0.08;
  const x = lastSnapshot.position.x * scale;
  const z = lastSnapshot.position.z * scale;

  return (
    <group position={[x, 0.31, z]}>
      {/* Landing ring on ground plane */}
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