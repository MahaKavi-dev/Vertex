import { useRef, useState, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, Grid, OrbitControls, Html } from "@react-three/drei";
import type { Mesh, Vector3 } from "three";
import { Vector3 as ThreeVector3 } from "three";
import PreviewControls from "./PreviewControls";

interface ProjectileSceneProps {
  isPlaying: boolean;
}

function ProjectileScene({ isPlaying }: ProjectileSceneProps) {
  const ballRef = useRef<Mesh>(null);
  const vxArrowRef = useRef<Mesh>(null);
  const vyArrowRef = useRef<Mesh>(null);

  const [simTime, setSimTime] = useState(0);

  // Conceptual parameters for educational demonstration (pure M1 visualization)
  const v0 = 12; // m/s
  const y0 = 4; // m height
  const g = 9.81; // m/s²
  const scale = 0.35; // Visual 3D scale

  // Compute flight duration: y(t) = y0 - 0.5*g*t^2 = 0 => t = sqrt(2*y0/g)
  const flightTime = useMemo(() => Math.sqrt((2 * y0) / g), [y0, g]);

  // Pre-calculate trajectory path points for smooth visual line curve
  const trajectoryPoints = useMemo(() => {
    const points: Vector3[] = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * flightTime;
      const x = v0 * t * scale - 3;
      const y = (y0 - 0.5 * g * t * t) * scale + 0.3;
      points.push(new ThreeVector3(x, y, 0));
    }
    return points;
  }, [flightTime, v0, y0, g, scale]);

  useFrame((_, delta) => {
    if (!isPlaying) return;

    setSimTime((prev) => {
      let next = prev + delta * 0.8;
      if (next > flightTime) {
        next = 0;
      }
      return next;
    });
  });

  // Current kinematic positions & velocities for preview
  const currentX = v0 * simTime * scale - 3;
  const currentY = Math.max(0.3, (y0 - 0.5 * g * simTime * simTime) * scale + 0.3);
  const currentVy = -g * simTime;

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[10, 15, 10]} intensity={1.1} />

      {/* Grid Floor */}
      <Grid
        position={[0, 0, 0]}
        args={[20, 20]}
        cellSize={1}
        cellThickness={0.8}
        cellColor="#475569"
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor="#64748b"
        fadeDistance={25}
      />

      {/* Launch Platform Tower */}
      <mesh position={[-3, (y0 * scale) / 2 + 0.15, 0]}>
        <boxGeometry args={[0.6, y0 * scale + 0.3, 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>

      {/* Parabolic Trajectory Line */}
      <Line
        points={trajectoryPoints}
        color="#3b82f6"
        lineWidth={3}
        dashed
        dashScale={2}
        dashSize={0.4}
        gapSize={0.2}
      />

      {/* Projectile Sphere */}
      <mesh ref={ballRef} position={[currentX, currentY, 0]}>
        <sphereGeometry args={[0.22, 32, 32]} />
        <meshStandardMaterial color="#0284c7" metalness={0.2} roughness={0.3} />

        {/* Dynamic Vector Annotations */}
        <Html position={[0, 0.6, 0]} center className="preview-vector-badge vx-badge">
          vₓ = {v0.toFixed(0)} m/s (Const)
        </Html>
        <Html position={[0, -0.6, 0]} center className="preview-vector-badge vy-badge">
          vᵧ = {currentVy.toFixed(1)} m/s (Accelerating)
        </Html>
      </mesh>

      {/* Horizontal Velocity Vector Arrow (v_x) */}
      <mesh ref={vxArrowRef} position={[currentX + 0.6, currentY, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[0.08, 0.3, 16]} />
        <meshBasicMaterial color="#06b6d4" />
      </mesh>

      {/* Gravity Vector Arrow (g) */}
      <mesh
        ref={vyArrowRef}
        position={[currentX, currentY - 0.5, 0]}
        rotation={[0, 0, Math.PI]}
      >
        <coneGeometry args={[0.08, 0.3, 16]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        maxPolarAngle={Math.PI / 2 - 0.05}
        minPolarAngle={Math.PI / 6}
      />
    </>
  );
}

export default function ProjectilePreview() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const handleReset = () => {
    setIsPlaying(false);
    setResetKey((prev) => prev + 1);
    setTimeout(() => setIsPlaying(true), 50);
  };

  return (
    <div className="concept-preview-card">
      <PreviewControls
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        onReset={handleReset}
        label="Kinematic Concept Preview (2D Trajectory)"
      />

      <div className="preview-canvas-container">
        <Canvas
          key={resetKey}
          camera={{ position: [2, 3, 9], fov: 45 }}
          aria-label="3D Educational Projectile Trajectory Preview"
        >
          <ProjectileScene isPlaying={isPlaying} />
        </Canvas>
      </div>

      <div className="preview-caption-bar">
        <div className="caption-item">
          <span className="caption-dot vx-dot" />
          <span>
            <strong>Horizontal Motion (vₓ):</strong> Constant velocity due to zero horizontal acceleration (ideal conditions).
          </span>
        </div>
        <div className="caption-item">
          <span className="caption-dot vy-dot" />
          <span>
            <strong>Vertical Acceleration (g):</strong> Constant downward gravitational pull increasing vertical speed over time.
          </span>
        </div>
      </div>
    </div>
  );
}
