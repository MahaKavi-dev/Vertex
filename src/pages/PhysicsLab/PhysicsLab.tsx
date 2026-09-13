import { useEffect,useState  } from "react";
import { Canvas } from "@react-three/fiber";
import { RotateCcw, ChevronDown } from "lucide-react";

import Toolbar from "../../components/layouts/Toolbar";
import Sidebar from "../../components/layouts/Sidebar";
import ExperimentPanel from "../../components/panels/ExperimentPanel";
import { useUIStore } from "../../stores/uiStore";
import PhysicsScene from "../../three/scene/PhysicsScene";
import AnalysisDashboard from "../../components/panels/AnalysisDashboard";
import SimulationGraphs from "../../components/panels/SimulationGraphs";
import LiveTelemetry from "../../components/panels/LiveTelemetry";
import ExperimentHistory from "../../components/panels/ExperimentHistory";
import {EXPERIMENT_REGISTRY,
type ExperimentId,
} from "../../modules/experiments/experimentRegistry";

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
  const setSidebarCollapsed = useUIStore((state) => state.setSidebarCollapsed);
  const resetCameraView = useUIStore((state) => state.resetCameraView);
  const [selectedExperiment, setSelectedExperiment] =
  useState<ExperimentId>("projectile_motion");

  useEffect(() => {
    if (window.innerWidth > 850) {
      setSidebarCollapsed(true);
    }
  }, [setSidebarCollapsed]);

  const activePanel = useUIStore((state) => state.activePanel);
  const showHistory =
    activePanel === "my-experiments" ||
    activePanel === "recent" ||
    activePanel === "favorites";

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "var(--vertex-bg)",
        color: "var(--vertex-text)",
      }}
    >
      {/* TOP TOOLBAR */}

      <Toolbar />

      {/* MAIN WORKSPACE */}

      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          overflow: "hidden",
        }}
      >
        {/* MAIN SIDEBAR */}

        <Sidebar />

        {/* ELEMENTS PANEL */}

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
          {/* ELEMENTS */}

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

          {elements.map((element) => (
            <button
              key={element.name}
              style={{
                width: "100%",
                height: "34px",
                marginBottom: "4px",
                border: "1px solid transparent",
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
                transition: "all 0.15s ease",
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

              <span>{element.name}</span>
            </button>
          ))}

          {/* MODELS */}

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
            Browse pre-built models
          </div>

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

        {/* 3D WORKSPACE */}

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
          {/* EXPERIMENT SELECTOR & WORKSPACE INFO */}

          <div
            className="workspace-info"
            style={{
              position: "absolute",
              top: "12px",
              left: "12px",
              zIndex: 10,
              padding: "6px 10px",
              borderRadius: "6px",
              background: "color-mix(in srgb, var(--vertex-surface, #0f172a) 90%, transparent)",
              border: "1px solid var(--vertex-border, rgba(51, 65, 85, 0.45))",
              backdropFilter: "blur(6px)",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.25)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                fontSize: "8px",
                fontWeight: 700,
                letterSpacing: "0.6px",
                color: "#64748b",
                userSelect: "none",
              }}
            >
              EXPERIMENT
            </div>

            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                marginTop: "2px",
              }}
            >
              <select
                value={selectedExperiment}
                onChange={(event) =>
                  setSelectedExperiment(event.target.value as ExperimentId)
                }
                aria-label="Select experiment"
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: "#cbd5e1",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  paddingRight: "16px",
                  fontFamily: "inherit",
                }}
              >
                {EXPERIMENT_REGISTRY.map((experiment) => (
                  <option
                    key={experiment.id}
                    value={experiment.id}
                    disabled={!experiment.available}
                    style={{
                      background: "#0f172a",
                      color: experiment.available ? "#cbd5e1" : "#64748b",
                    }}
                  >
                    {experiment.name}
                    {!experiment.available ? " — Coming Soon" : ""}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={11}
                style={{
                  position: "absolute",
                  right: 0,
                  pointerEvents: "none",
                  color: "#64748b",
                }}
              />
            </div>
          </div>

          {/* CAMERA CONTROLS & HELP */}

          <div
            className="workspace-camera-controls"
            style={{
              position: "absolute",
              top: "12px",
              right: "12px",
              zIndex: 5,
              padding: "5px 9px",
              borderRadius: "6px",
              background: "color-mix(in srgb, var(--vertex-surface, #0f172a) 90%, transparent)",
              border: "1px solid var(--vertex-border, rgba(51, 65, 85, 0.45))",
              color: "var(--vertex-text, #94a3b8)",
              fontSize: "9px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.25)",
              backdropFilter: "blur(6px)",
            }}
          >
            <span style={{ color: "#64748b", userSelect: "none" }}>
              Drag: Orbit · Right-drag: Pan · Scroll: Zoom
            </span>

            <button
              onClick={resetCameraView}
              title="Reset 3D camera view"
              style={{
                padding: "3px 7px",
                borderRadius: "4px",
                background: "var(--vx-primary, #3b82f6)",
                color: "#ffffff",
                border: "none",
                fontSize: "9px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <RotateCcw size={10} />
              <span>Reset View</span>
            </button>
          </div>

          {/* 3D CANVAS */}

          <Canvas
            camera={{
              position: [7, 4.5, 7],
              fov: 50,
            }}
            dpr={[1, 2]}
          >
            <PhysicsScene />
          </Canvas>

          {/* ASK VERTEX */}

          <div
            className="physics-ask"
            style={{
              position: "absolute",
              left: "50%",
              bottom: "14px",
              transform: "translateX(-50%)",
              width: "min(520px, 70%)",
              height: "42px",
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              padding: "0 5px 0 12px",
              boxSizing: "border-box",
              background:
                "color-mix(in srgb, var(--vertex-surface) 92%, transparent)",
              border: "1px solid var(--vertex-border)",
              borderRadius: "8px",
              boxShadow:
                "0 10px 35px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(59, 130, 246, 0.04)",
              backdropFilter: "blur(8px)",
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
                background: "transparent",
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
                justifyContent: "center",
              }}
            >
              ↑
            </button>
          </div>
        </main>

        {/* RIGHT EXPERIMENT PANEL */}

        <div
          className="physics-right-panel"
          style={{
            width: "280px",
            flexShrink: 0,
            background: "var(--vertex-surface)",
            borderLeft: "1px solid var(--vertex-border)",
            overflowY: "auto",
          }}
        >
          <ExperimentPanel />
          <AnalysisDashboard />
          <LiveTelemetry />
          <SimulationGraphs />
        </div>
      </div>

      {showHistory && <ExperimentHistory />}
    </div>
  );
}