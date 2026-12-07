import SettingsPanel from "../../components/panels/SettingsPanel";
import { lazy, Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useSearchParams } from "react-router-dom";
import {
  RotateCcw,
  ChevronDown,
  Clock,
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
import AnalysisDashboard from "../../components/panels/AnalysisDashboard";
import SimulationGraphs from "../../components/panels/SimulationGraphs";
import LiveTelemetry from "../../components/panels/LiveTelemetry";
import ExperimentHistory from "../../components/panels/ExperimentHistory";
import GenericExperimentConfigPanel from "../../components/panels/GenericExperimentConfigPanel";
import "../../components/panels/GenericExperimentConfigPanel.css";
import AIExplanationPanel from "../../components/panels/AIExplanationPanel";
import { generateAIExplanation } from "../../lib/ai";
import {
  EXPERIMENT_REGISTRY,
  getExperimentDefinition,
} from "../../modules/experiments/experimentRegistry";
import type { ExperimentType } from "../../modules/physics/types/genericExperiment";
import "./PhysicsLab.css";

type AnalysisTab = "telemetry" | "measurements" | "graphs" | "ai";

const PhysicsScene = lazy(() => import("../../three/scene/PhysicsScene"));

export function PhysicsLab() {
  const [searchParams] = useSearchParams();
  const expParam = searchParams.get("experiment") || searchParams.get("id");

  const setSidebarCollapsed = useUIStore((state) => state.setSidebarCollapsed);
  const resetCameraView = useUIStore((state) => state.resetCameraView);

  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const setSelectedExperiment = useUIStore((state) => state.setSelectedExperiment);

  const simulationError = useUIStore((state) => state.simulationError);
  const simulationInitializing = useUIStore((state) => state.simulationInitializing);
  const simulationCompleted = useUIStore((state) => state.simulationCompleted);
  const simulationMeasurements = useUIStore((state) => state.simulationMeasurements);
  const genericConfig = useUIStore((state) => state.genericConfig);
  const experimentName = useUIStore((state) => state.experimentName);
  const experimentDescription = useUIStore((state) => state.experimentDescription);
  const setAILoading = useUIStore((state) => state.setAILoading);
  const setAIError = useUIStore((state) => state.setAIError);
  const setAIExplanation = useUIStore((state) => state.setAIExplanation);
  const resetSimulation = useUIStore((state) => state.resetSimulation);

  const activePanel = useUIStore((state) => state.activePanel);
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<AnalysisTab>("telemetry");
  const [aiQuestion, setAiQuestion] = useState("");

  // Visual overlay toggles (kept for experiment observation)
  const [showTrajectory, setShowTrajectory] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);

  const routeExperiment = expParam === "projectile_motion"
    ? "projectile_motion"
    : expParam
      ? getExperimentDefinition(expParam)?.id as ExperimentType | undefined
      : undefined;
  const routeSelectionReady = !routeExperiment || selectedExperiment === routeExperiment;

  useEffect(() => {
    if (routeExperiment) setSelectedExperiment(routeExperiment);
  }, [routeExperiment, setSelectedExperiment]);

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

  const submitAIQuestion = async () => {
    const question = aiQuestion.trim();
    if (!question || !simulationCompleted || simulationMeasurements.length === 0) return;

    try {
      setAILoading(true);
      setAIError(null);
      const explanation = await generateAIExplanation(
        {
          name: experimentName.trim() || expDefinition.name,
          description: experimentDescription.trim() || expDefinition.description,
          experiment_type: selectedExperiment,
          configuration: genericConfig,
        },
        { measurements: simulationMeasurements as unknown as Array<Record<string, unknown>> },
        question,
      );
      setAIExplanation(explanation);
      setActiveAnalysisTab("ai");
    } catch (error) {
      setAIError(error instanceof Error ? error.message : "Unable to answer the question right now.");
    } finally {
      setAILoading(false);
    }
  };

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

          {/* CARD 2: GENERIC EXPERIMENT CONFIGURATION */}
          <GenericExperimentConfigPanel />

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
            {routeSelectionReady && (
              <Suspense fallback={null}>
                <PhysicsScene />
              </Suspense>
            )}
          </Canvas>

          {simulationInitializing && (
            <div className="physics-runtime-loading" role="status" aria-live="polite">
              <div className="physics-loading-spinner" />
              <strong>Preparing experiment</strong>
              <span>Initializing the physics scene...</span>
            </div>
          )}

          {simulationError && (
            <div className="physics-runtime-error" role="alert">
              <div>
                <strong>Simulation error</strong>
                <span>{simulationError}</span>
              </div>
              <button type="button" onClick={resetSimulation}>Reset</button>
            </div>
          )}

          {/* ASK VERTEX PROMPT BAR */}
          <div className="workspace-ask-bar">
            <span className="ask-sparkle-icon">✦</span>

            <input
              type="text"
              placeholder={simulationCompleted ? "Ask VERTEX about these results..." : "Run the experiment first, then ask VERTEX a question..."}
              className="ask-input-field"
              value={aiQuestion}
              disabled={!simulationCompleted || simulationMeasurements.length === 0}
              onChange={(event) => setAiQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submitAIQuestion();
                }
              }}
            />

            <button
              aria-label="Submit question to VERTEX AI"
              className="ask-submit-btn"
              disabled={!simulationCompleted || simulationMeasurements.length === 0 || !aiQuestion.trim()}
              onClick={() => void submitAIQuestion()}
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
