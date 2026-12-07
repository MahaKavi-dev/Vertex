import { useUIStore } from "../../stores/uiStore";

const WORLD_SCALE = 0.08;
const GROUND_Y = 0.3;

export default function LaunchPlatform() {
  const initialHeight = useUIStore((state) => {
    const height = state.genericConfig.initialHeight;
    return typeof height === "number" && Number.isFinite(height) ? height : 0;
  });

  const theme = useUIStore((state) => state.theme);

  const lightTheme = theme === "light";

  if (initialHeight <= 0) {
    return null;
  }

  /*
   * Physics height is converted into the same visual Y coordinate
   * used by Projectile and Trajectory.
   */
  const topY = GROUND_Y + initialHeight * WORLD_SCALE;

  /*
   * The block is intentionally wider/deeper than the physics scale.
   * These are visual dimensions and do not affect the physics collider.
   */
  const blockWidth = 1.3;
  const blockDepth = 1.4;

  /*
   * Keep the launch edge at x = 0.
   * The block extends backwards into negative X.
   */
  const blockCenterX = -blockWidth / 2;

  const blockHeight = initialHeight * WORLD_SCALE;

  /*
   * Small top ledge extending beyond the main block.
   */
  const ledgeWidth = 0.95;
  const ledgeDepth = 1.65;
  const ledgeThickness = 0.12;

  const ledgeCenterX = -ledgeWidth / 2;

  const pillarColor = lightTheme ? "#a8b0ba" : "#475569";
  const pillarSideColor = lightTheme ? "#7f8a96" : "#334155";
  const ledgeColor = lightTheme ? "#c4cbd3" : "#64748b";

  return (
    <group>
      {/* Main elevated block */}
      <mesh
        position={[
          blockCenterX,
          GROUND_Y + blockHeight / 2,
          0,
        ]}
      >
        <boxGeometry
          args={[
            blockWidth,
            blockHeight,
            blockDepth,
          ]}
        />

        <meshStandardMaterial
          color={pillarColor}
          roughness={0.82}
          metalness={0.08}
        />
      </mesh>

      {/* Dark side/back accent for depth */}
      <mesh
        position={[
          -blockWidth + 0.015,
          GROUND_Y + blockHeight / 2,
          0,
        ]}
      >
        <boxGeometry
          args={[
            0.03,
            blockHeight,
            blockDepth + 0.02,
          ]}
        />

        <meshStandardMaterial
          color={pillarSideColor}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      {/* Launch ledge extending to x = 0 */}
      <mesh
        position={[
          ledgeCenterX,
          topY + ledgeThickness / 2,
          0,
        ]}
      >
        <boxGeometry
          args={[
            ledgeWidth,
            ledgeThickness,
            ledgeDepth,
          ]}
        />

        <meshStandardMaterial
          color={ledgeColor}
          roughness={0.65}
          metalness={0.08}
        />
      </mesh>
    </group>
  );
}