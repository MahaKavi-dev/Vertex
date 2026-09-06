import { useState } from "react";
import { Canvas } from "@react-three/fiber";

import Toolbar from "../../components/layouts/Toolbar";
import Sidebar from "../../components/layouts/Sidebar";
import ProjectileConfigurationPanel from "../../components/panels/ProjectileConfigurationPanel";
import { projectileMotionExampleConfig } from "../../modules/physics/experiments/projectileMotion";
import type {
  ProjectileMotionExperiment,
  ProjectileMotionMeasurements,
} from "../../modules/physics/types/experiment";
import { useUIStore } from "../../stores/uiStore";
import ExperimentPanel from "../../components/panels/ExperimentPanel";
import PhysicsScene from "../../three/scene/PhysicsScene";

const elements = [
  {
    name: "Pendulum",
    icon: "◉",
  },
  {
    name: "Force",
    icon: "↗",
  },
  {
    name: "Magnet",
    icon: "♢",
  },
  {
    name: "Charge",
    icon: "⚡",
  },
  {
    name: "Incline",
    icon: "◢",
  },
];

export default function PhysicsLab() {
  const setEditMode = useUIStore((state) => state.setEditMode);
  const [preparedExperiment, setPreparedExperiment] = useState<ProjectileMotionExperiment>();
  const [measurements, setMeasurements] = useState<ProjectileMotionMeasurements>();
  const boxPosition: [number, number, number] = [0, 0.5, 0];
  const boxSize: [number, number, number] = [1, 1, 1];

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",

        display: "flex",
        flexDirection: "column",

        overflow: "hidden",

        background: "var(--vertex-bg)",

        color: "var(--vertex-text)",
      }}
    >
      <Toolbar
        canRun={preparedExperiment !== undefined}
        onRun={() => {
          if (preparedExperiment && measurements) setEditMode("simulation");
        }}
      />

      {/* =====================================
          TOP TOOLBAR
      ====================================== */}

      <Toolbar />


      {/* =====================================
          MAIN WORKSPACE
      ====================================== */}

      <div
        style={{
          flex: 1,

          minHeight: 0,

          display: "flex",

          overflow: "hidden",
        }}
      >

        {/* =================================
            MAIN SIDEBAR
        ================================= */}

        <Sidebar />


        {/* =================================
            ELEMENTS PANEL
        ================================= */}

        <aside
          className="physics-elements"
          style={{
            width: "145px",

            flexShrink: 0,

            padding: "12px 8px",

            boxSizing: "border-box",

            background: "var(--vertex-surface)",

            borderRight: "1px solid var(--vertex-border)",

            overflowY: "auto",
          }}
        >

          {/* Elements heading */}

          <div
            style={{
              color: "#475569",

              fontSize: "10px",

              fontWeight: 700,

              letterSpacing: "0.8px",

              marginBottom: "8px",

              paddingLeft: "4px",
            }}
          >
            ELEMENTS
          </div>


          {/* Element buttons */}

          {elements.map((element) => (

            <button
              key={element.name}
              style={{
                width: "100%",

                height: "34px",

                marginBottom: "4px",

                border:
                  "1px solid transparent",

                borderRadius: "5px",

                background: "var(--vertex-surface-3)",

                color: "var(--vertex-text-muted)",

                display: "flex",

                alignItems: "center",

                gap: "7px",

                padding: "0 7px",

                fontSize: "12px",

                cursor: "pointer",

                textAlign: "left",

                transition:
                  "all 0.15s ease",
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.background =
                  "var(--vertex-surface-2)";

                event.currentTarget.style.borderColor =
                  "var(--vertex-border)";

                event.currentTarget.style.color =
                  "var(--vertex-text-secondary)";
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.background =
                  "var(--vertex-surface-3)";
                event.currentTarget.style.borderColor =
                  "transparent";

                event.currentTarget.style.color =
                  "var(--vertex-text-muted)";
              }}
            >

              <span
                style={{
                  width: "15px",

                  textAlign: "center",

                  color: "#60a5fa",

                  flexShrink: 0,
                }}
              >
                {element.icon}
              </span>

              <span>
                {element.name}
              </span>

            </button>

          ))}


          {/* =================================
              MODELS
          ================================= */}

          <div
            style={{
              marginTop: "20px",

              color: "#475569",

              fontSize: "10px",

              fontWeight: 700,

              letterSpacing: "0.8px",

              marginBottom: "8px",

              paddingLeft: "4px",
            }}
          >
            MODELS
          </div>


          {/* Browse models */}

          <div
            style={{
              padding: "8px",

              borderRadius: "5px",

              background: "var(--vertex-surface-2)",
              border: "1px solid var(--vertex-border-soft)",
              color: "var(--vertex-text-muted)",

              fontSize: "12px",

              lineHeight: 1.5,
            }}
          >
            Browse pre-built
            models
          </div>


          {/* Projectile Motion */}

          <button
            style={{
              width: "100%",

              marginTop: "5px",

              padding: "8px",

              borderRadius: "5px",
              background: "var(--vertex-input-bg)",
              border: "1px solid var(--vertex-border-soft)",
              color: "var(--vertex-blue-light)",

              fontSize: "8px",

              cursor: "pointer",

              textAlign: "left",

              lineHeight: 1.4,
            }}
          >
            Projectile Motion →
          </button>

        </aside>


        {/* =================================
            3D WORKSPACE
        ================================= */}

        <main
          className="physics-workspace"
          style={{
            flex: 1,

            minWidth: 0,
            minHeight: 0,

            position: "relative",

            overflow: "hidden",

            background: "var(--vertex-workspace-bg)",
          }}
        >

          {/* =================================
              WORKSPACE LABEL
          ================================= */}

          <div
            className="workspace-info"
            style={{
              position: "absolute",

              top: "12px",
              left: "12px",

              zIndex: 5,

              padding: "7px 10px",

              borderRadius: "5px",

              background:
                "rgba(15, 23, 42, 0.88)",

              border:
                "1px solid rgba(51, 65, 85, 0.65)",

              fontSize: "8px",

              color: "#64748b",

              pointerEvents: "none",

              backdropFilter:
                "blur(6px)",
            }}
          >

            <div>
              PHYSICS WORKSPACE
            </div>

            <strong
              style={{
                display: "block",

                marginTop: "2px",

                color: "#cbd5e1",

                fontSize: "10px",
              }}
            >
              Projectile Motion
            </strong>

          </div>


          {/* =================================
              CAMERA HELP
          ================================= */}

          <div
            className="workspace-help"
            style={{
              position: "absolute",

              top: "12px",
              right: "12px",

              zIndex: 5,

              padding: "7px 10px",

              borderRadius: "5px",

              background:
                "rgba(15, 23, 42, 0.75)",

              border:
                "1px solid rgba(51, 65, 85, 0.45)",

              color: "#64748b",

              fontSize: "8px",

              pointerEvents: "none",

              backdropFilter:
                "blur(6px)",
            }}
          >
            Drag to orbit · Scroll to zoom
          </div>


          {/* =================================
              3D CANVAS
          ================================= */}

          <Canvas
            camera={{
              position: [7, 4.5, 7],
              fov: 50,
            }}
            dpr={[1, 2]}
          >
            <PhysicsScene />
          </Canvas>


          {/* =================================
              ASK VERTEX
          ================================= */}

          <div
            className="physics-ask"
            style={{
              position: "absolute",

              left: "50%",

              bottom: "14px",

              transform:
                "translateX(-50%)",

              width:
                "min(520px, 70%)",

              height: "42px",

              zIndex: 10,

              display: "flex",

              alignItems: "center",

              padding:
                "0 5px 0 12px",

              boxSizing: "border-box",

              background:
                "color-mix(in srgb, var(--vertex-surface) 92%, transparent)",
              border:
                "1px solid var(--vertex-border)",

              borderRadius: "8px",

              boxShadow:
                "0 10px 35px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(59, 130, 246, 0.04)",

              backdropFilter:
                "blur(8px)",
            }}
          >

            <span
              style={{
                color: "#60a5fa",

                marginRight: "9px",

                fontSize: "13px",
              }}
            >
              ✦
            </span>


            <input
              type="text"
              placeholder="Ask VERTEX what you want to do..."
              style={{
                flex: 1,

                minWidth: 0,

                border: "none",

                outline: "none",

                background:
                  "transparent",

                color: "#cbd5e1",

                fontSize: "11px",
              }}
            />


            <button
              style={{
                width: "32px",

                height: "32px",

                border: "none",

                borderRadius: "6px",

                background: "#3b82f6",

                color: "white",

                cursor: "pointer",

                fontSize: "12px",

                display: "flex",

                alignItems: "center",

                justifyContent:
                  "center",
              }}
            >
              ↑
            </button>

          </div>

        </main>


        {/* =================================
            RIGHT EXPERIMENT PANEL
        ================================= */}

        <ExperimentPanel />

      </div>

    </div>
  );
}