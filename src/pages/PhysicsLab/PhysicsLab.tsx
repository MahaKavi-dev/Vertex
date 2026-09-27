import SettingsPanel from "../../components/panels/SettingsPanel";
import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useSearchParams } from "react-router-dom";
import {
  RotateCcw,
  ChevronDown,
  Clock,
  Sliders,
  Eye,
  BarChart3,
  FlaskConical,
  Sparkles,
  Activity,
  Layers,
} from "lucide-react";

import Toolbar from "../../components/layouts/Toolbar";
import Sidebar from "../../components/layouts/Sidebar";
import { useUIStore } from "../../stores/uiStore";
import PhysicsScene from "../../three/scene/PhysicsScene";
import AnalysisDashboard from "../../components/panels/AnalysisDashboard";
import SimulationGraphs from "../../components/panels/SimulationGraphs";
import LiveTelemetry from "../../components/panels/LiveTelemetry";
import ExperimentHistory from "../../components/panels/ExperimentHistory";
import AIExplanationPanel from "../../components/panels/AIExplanationPanel";
import {
  EXPERIMENT_REGISTRY,
  getExperimentDefinition,
} from "../../modules/experiments/experimentRegistry";
import type { ExperimentType } from "../../modules/physics/types/genericExperiment";
import "./PhysicsLab.css";

type AnalysisTab = "telemetry" | "measurements" | "graphs" | "ai";

export default function PhysicsLab() {
  const [searchParams] = useSearchParams();
  const expParam = searchParams.get("experiment") || searchParams.get("id");

  const setSidebarCollapsed = useUIStore((state) => state.setSidebarCollapsed);
  const resetCameraView = useUIStore((state) => state.resetCameraView);

  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const setSelectedExperiment = useUIStore((state) => state.setSelectedExperiment);

  const simulationRunning = useUIStore((state) => state.simulationRunning);

  const projectileConfig = useUIStore((state) => state.projectileConfig);
  const setProjectileConfig = useUIStore((state) => state.setProjectileConfig);

  const activePanel = useUIStore((state) => state.activePanel);
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisTab>("telemetry");

  // Visual overlay toggles (kept for experiment observation)
  const [showTrajectory, setShowTrajectory] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);

  // Sync route param to selected experiment if provided
  useEffect(() => {
    if (expParam) {
      if (expParam === "horizontal_projectile" || expParam === "projectile_motion") {
        setSelectedExperiment("projectile_motion");
      }
    }
  }, [expParam, setSelectedExperiment]);

  useEffect(() => {
    if (window.innerWidth > 850) {
      setSidebarCollapsed(true);
    }
  }, [setSidebarCollapsed]);

  // Lookup active experiment registry definition
  const expDefinition =
    getExperimentDefinition(selectedExperiment) ||
    getExperimentDefinition("horizontal_projectile") ||
    EXPERIMENT_REGISTRY[0];

  const showHistory =
    activePanel === "my-experiments" ||
    activePanel === "recent" ||
    activePanel === "favorites";

  return (
    <div className="physics-lab-shell">
      {/* TOP TOOLBAR */}
      <Toolbar />

      {/* MAIN WORKSPACE LAYOUT */}
      <div className="lab-main-workspace">
        {/* MAIN NAVIGATION SIDEBAR */}
        <Sidebar />

        {/* EXPERIMENT-CONTEXTUAL CONTROL PANEL (REPLACES GENERIC ELEMENTS) */}
        <aside className="contextual-experiment-sidebar">
          {/* CARD 1: EXPERIMENT METADATA */}
          <div className="contextual-card">
            <div className="contextual-card-title">
              <FlaskConical size={13} />
              <span>Experiment</span>
            </div>
            <div className="exp-meta-header">
              <h3 className="exp-meta-name">{expDefinition.name}</h3>
              <span className="exp-meta-category">{expDefinition.categoryName}</span>
            </div>
            <div className="exp-badges-row">
              <span className="difficulty-tag">{expDefinition.difficulty}</span>
              <span className="time-tag">
                <Clock size={11} /> {expDefinition.estimatedTime}
              </span>
            </div>
          </div>

          {/* CARD 2: SETUP / INITIAL PARAMETERS */}
          <div className="contextual-card">
            <div className="contextual-card-title">
              <Sliders size={13} />
              <span>Setup Parameters</span>
            </div>

            <div className="param-input-group">
              <div className="param-label-row">
                <span>Initial Height (y₀)</span>
                <span className="param-val-readout">{projectileConfig.initialHeight} m</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={projectileConfig.initialHeight}
                onChange={(e) =>
                  setProjectileConfig({
                    ...projectileConfig,
                    initialHeight: Number(e.target.value),
                  })
                }
                className="param-slider"
                disabled={simulationRunning}
              />
            </div>

            <div className="param-input-group">
              <div className="param-label-row">
                <span>Initial Speed (v₀)</span>
                <span className="param-val-readout">{projectileConfig.initialVelocity} m/s</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={projectileConfig.initialVelocity}
                onChange={(e) =>
                  setProjectileConfig({
                    ...projectileConfig,
                    initialVelocity: Number(e.target.value),
                  })
                }
                className="param-slider"
                disabled={simulationRunning}
              />
            </div>

            <div className="param-input-group">
              <div className="param-label-row">
                <span>Gravity (g)</span>
                <span className="param-val-readout">{projectileConfig.gravity} m/s²</span>
              </div>
              <input
                type="range"
                min={1}
                max={25}
                step={0.1}
                value={projectileConfig.gravity}
                onChange={(e) =>
                  setProjectileConfig({
                    ...projectileConfig,
                    gravity: Number(e.target.value),
                  })
                }
                className="param-slider"
                disabled={simulationRunning}
              />
            </div>

            <div className="param-input-group">
              <div className="param-label-row">
                <span>Launch Angle (θ)</span>
                <span className="param-val-readout">0° · Horizontal</span>
              </div>
            </div>
          </div>

          {/* CARD 3: OBSERVE / VISUAL OVERLAYS */}
          <div className="contextual-card">
            <div className="contextual-card-title">
              <Eye size={13} />
              <span>Observation Toggles</span>
            </div>

            <div className="observe-toggle-row">
              <span>Trajectory Line</span>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={showTrajectory}
                  onChange={(e) => setShowTrajectory(e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="observe-toggle-row">
              <span>Velocity Vectors</span>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={showVectors}
                  onChange={(e) => setShowVectors(e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="observe-toggle-row">
              <span>Distance Markers</span>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={showMarkers}
                  onChange={(e) => setShowMarkers(e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>

          {/* CARD 4: ANALYZE / PANEL SWITCHER */}
          <div className="contextual-card">
            <div className="contextual-card-title">
              <BarChart3 size={13} />
              <span>Analysis Views</span>
            </div>

            <div className="analyze-tab-buttons">
              <button
                type="button"
                className={`analyze-tab-btn ${activeAnalysisTab === "telemetry" ? "active" : ""}`}
                onClick={() => setActiveAnalysisTab("telemetry")}
              >
                <Activity size={12} /> Telemetry
              </button>

              <button
                type="button"
                className={`analyze-tab-btn ${activeAnalysisTab === "measurements" ? "active" : ""}`}
                onClick={() => setActiveAnalysisTab("measurements")}
              >
                <Layers size={12} /> Results
              </button>

              <button
                type="button"
                className={`analyze-tab-btn ${activeAnalysisTab === "graphs" ? "active" : ""}`}
                onClick={() => setActiveAnalysisTab("graphs")}
              >
                <BarChart3 size={12} /> Graphs
              </button>

              <button
                type="button"
                className={`analyze-tab-btn ${activeAnalysisTab === "ai" ? "active" : ""}`}
                onClick={() => setActiveAnalysisTab("ai")}
              >
                <Sparkles size={12} /> AI Guide
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D WORKSPACE */}
        <main className="center-3d-workspace">
          {/* EXPERIMENT SELECTOR OVERLAY */}
          <div className="workspace-experiment-card">
            <div className="workspace-card-label">EXPERIMENT</div>
            <div className="workspace-select-wrapper">
              <select
                value={selectedExperiment}
                onChange={(event) =>
                  setSelectedExperiment(event.target.value as ExperimentType)
                }
                aria-label="Select experiment"
                className="workspace-exp-select"
              >
                {EXPERIMENT_REGISTRY.map((experiment) => (
                  <option
                    key={experiment.id}
                    value={experiment.id}
                    disabled={!experiment.available}
                    style={{
                      background: "var(--vertex-surface, #0f172a)",
                      color: experiment.available ? "var(--vertex-text, #cbd5e1)" : "var(--vertex-text-muted, #64748b)",
                    }}
                  >
                    {experiment.name}
                    {!experiment.available ? " — Coming Soon" : ""}
                  </option>
                ))}
              </select>
              <ChevronDown size={11} className="workspace-select-icon" />
            </div>
          </div>

          {/* CAMERA CONTROLS & HELP OVERLAY */}
          <div className="workspace-camera-card">
            <span className="camera-hint-text">
              Drag: Orbit · Right-drag: Pan · Scroll: Zoom
            </span>

            <button
              onClick={resetCameraView}
              title="Reset 3D camera view"
              className="camera-reset-btn"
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

          {/* ASK VERTEX PROMPT BAR */}
          <div className="workspace-ask-bar">
            <span className="ask-sparkle-icon">✦</span>

            <input
              type="text"
              placeholder="Ask VERTEX what you want to analyze in this simulation..."
              className="ask-input-field"
            />

            <button
              aria-label="Submit question to VERTEX AI"
              className="ask-submit-btn"
            >
              ↑
            </button>
          </div>
        </main>

        {/* RIGHT ANALYSIS SIDEBAR */}
        <div className="right-analysis-sidebar">
          {activeAnalysisTab === "telemetry" && (
            <>
              <LiveTelemetry />
              <AnalysisDashboard />
            </>
          )}

          {activeAnalysisTab === "measurements" && (
            <>
              <AnalysisDashboard />
              <LiveTelemetry />
            </>
          )}

          {activeAnalysisTab === "graphs" && (
            <>
              <SimulationGraphs />
              <LiveTelemetry />
            </>
          )}

          {activeAnalysisTab === "ai" && (
            <>
              <AIExplanationPanel />
              <LiveTelemetry />
            </>
          )}
        </div>
      </div>

      {showHistory && <ExperimentHistory />}

      {activePanel === "settings" && <SettingsPanel />}
    </div>
  );
}
