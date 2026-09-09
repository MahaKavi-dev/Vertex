import React, { useRef, Component } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Grid } from "@react-three/drei";
import type { Mesh, Group } from "three";
import { useUIStore } from "../../stores/uiStore";

class CanvasErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("Scientific 3D canvas failed to render, using CSS fallback:", error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const CSSGridFallback: React.FC<{ isLight: boolean }> = ({ isLight }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      backgroundImage: isLight
        ? "radial-gradient(#cbd5e1 1px, transparent 1px)"
        : "radial-gradient(#1e293b 1px, transparent 1px)",
      backgroundSize: "24px 24px",
      opacity: 0.5,
      pointerEvents: "none",
    }}
  />
);

function FloatingScientificObjects() {
  const groupRef = useRef<Group>(null);
  const mesh1Ref = useRef<Mesh>(null);
  const mesh2Ref = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.05;
    }
    if (mesh1Ref.current) {
      mesh1Ref.current.rotation.x += delta * 0.2;
      mesh1Ref.current.rotation.y += delta * 0.3;
    }
    if (mesh2Ref.current) {
      mesh2Ref.current.rotation.y -= delta * 0.25;
      mesh2Ref.current.rotation.z += delta * 0.15;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Wireframe Icosahedron */}
      <mesh ref={mesh1Ref} position={[-4, 2, -3]}>
        <icosahedronGeometry args={[1.6, 1]} />
        <meshBasicMaterial color="#3b82f6" wireframe opacity={0.35} transparent />
      </mesh>

      {/* Wireframe Octahedron */}
      <mesh ref={mesh2Ref} position={[4, -1, -2]}>
        <octahedronGeometry args={[1.8, 0]} />
        <meshBasicMaterial color="#06b6d4" wireframe opacity={0.3} transparent />
      </mesh>

      {/* Outer Orbital Ring */}
      <mesh position={[0, 0, -4]} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[5, 0.02, 16, 100]} />
        <meshBasicMaterial color="#3b82f6" opacity={0.2} transparent />
      </mesh>
    </group>
  );
}

export const ScientificAuthBackground: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const theme = useUIStore((state) => state.theme);
  const isLight = theme === "light";

  return (
    <div
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        background: "var(--vx-bg)",
        color: "var(--vx-text)",
      }}
    >
      {/* 3D CANVAS BACKGROUND WITH ERROR BOUNDARY & FALLBACK */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
        }}
      >
        <CanvasErrorBoundary fallback={<CSSGridFallback isLight={isLight} />}>
          <Canvas
            camera={{ position: [0, 2, 8], fov: 45 }}
            dpr={[1, 1.5]}
            gl={{ antialias: true }}
          >
            <ambientLight intensity={isLight ? 0.8 : 0.4} />
            <directionalLight position={[10, 10, 5]} intensity={isLight ? 1 : 0.6} />

            <FloatingScientificObjects />

            <Grid
              args={[30, 30]}
              cellSize={1}
              cellThickness={isLight ? 0.5 : 0.6}
              cellColor={isLight ? "#cbd5e1" : "#1e293b"}
              sectionSize={5}
              sectionThickness={isLight ? 1 : 1.2}
              sectionColor={isLight ? "#94a3b8" : "#334155"}
              fadeDistance={25}
              fadeStrength={0.8}
              position={[0, -2, 0]}
            />
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      {/* OVERLAY CONTENT */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
        }}
      >
        {children}
      </div>
    </div>
  );
};
