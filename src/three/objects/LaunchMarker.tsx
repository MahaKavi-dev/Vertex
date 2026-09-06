export default function LaunchMarker() {
  return (
    <group position={[0, 0.05, 0]}>
      {/* Base marker */}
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