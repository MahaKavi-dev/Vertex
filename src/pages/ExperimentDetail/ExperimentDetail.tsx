import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Play,
  Sliders,
  Sparkles,
  AlertCircle,
  BookOpen,
  Layers,
  Globe,
  Compass,
  Gauge,
  HelpCircle,
  Check,
} from "lucide-react";

import {
  getExperimentDefinition,
  EXPERIMENT_REGISTRY,
} from "../../modules/experiments/experimentRegistry";

import { useUIStore } from "../../stores/uiStore";
import { validateProjectileMotionConfig } from "../../modules/physics/validation/experimentValidator";
import type { ProjectileMotionConfig } from "../../modules/physics/types/experiment";

import ExperimentVideoPlayer from "./components/ExperimentVideoPlayer";
import "./ExperimentDetail.css";

function getCategorySymbol(category: string) {
  switch (category) {
    case "kinematics":
      return "↗";
    case "dynamics":
      return "F";
    case "inclined_plane":
      return "∠";
    case "work_energy_power":
      return "W";
    case "momentum_collisions":
      return "↔";
    case "circular_rotational":
      return "⟳";
    case "oscillations_waves":
      return "∿";
    default:
      return "•";
  }
}

interface SliderControlItemProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}

function SliderControlItem({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: SliderControlItemProps) {
  return (
    <div className="interactive-param-item">
      <div className="interactive-param-header">
        <label>{label}</label>
        <span className="param-val-badge">
          {value.toFixed(step < 1 ? (step < 0.1 ? 2 : 1) : 0)} {unit}
        </span>
      </div>
      <div className="interactive-param-control">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const val = Number(e.target.value);
            if (!isNaN(val)) {
              onChange(val);
            }
          }}
        />
      </div>
    </div>
  );
}

type TabType =
  | "overview"
  | "theory"
  | "how_it_works"
  | "variables"
  | "applications"
  | "setup";

export default function ExperimentDetail() {
  const { experimentId } = useParams<{ experimentId: string }>();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabType>("overview");

  const projectileConfig = useUIStore((state) => state.projectileConfig);
  const setProjectileConfig = useUIStore((state) => state.setProjectileConfig);
  const setSelectedExperiment = useUIStore((state) => state.setSelectedExperiment);

  let experiment = experimentId
    ? getExperimentDefinition(experimentId)
    : undefined;

  // Routing Layer Mapping: If projectile_motion or horizontal_projectile, resolve to connected experiment
  if (
    !experiment &&
    (experimentId === "projectile_motion" || experimentId === "horizontal_projectile")
  ) {
    experiment = EXPERIMENT_REGISTRY.find(
      (e) => e.id === "horizontal_projectile" || e.id === "projectile_motion"
    );
  }

  const isConnected =
    experiment?.simulator.available === true ||
    experiment?.status === "connected" ||
    experiment?.id === "horizontal_projectile" ||
    experiment?.id === "projectile_motion";

  // For horizontal_projectile specifically, fix launch angle to 0° and air resistance to 0
  useEffect(() => {
    if (isConnected && experiment?.id === "horizontal_projectile") {
      setSelectedExperiment("projectile_motion");
      const currentConfig = useUIStore.getState().projectileConfig;
      if (currentConfig.launchAngle !== 0 || currentConfig.airResistance !== 0) {
        setProjectileConfig({
          ...currentConfig,
          launchAngle: 0,
          airResistance: 0,
        });
      }
    }
  }, [isConnected, experiment?.id, setSelectedExperiment, setProjectileConfig]);

  if (!experiment) {
    return (
      <div className="experiment-detail-page">
        <main className="experiment-detail-container">
          <Link to="/physics/experiments" className="experiment-detail-back">
            <ArrowLeft size={15} />
            Back to Experiments
          </Link>

          <div className="not-found-container">
            <div className="not-found-icon">
              <AlertCircle size={32} />
            </div>
            <h1 className="not-found-title">Experiment Not Found</h1>
            <p className="not-found-desc">
              The experiment identifier <code>"{experimentId}"</code> could not be found in the VERTEX registry.
            </p>
            <Link to="/physics/experiments" className="launch-button">
              Return to Experiments
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Validate current projectile config if connected
  const validation = isConnected
    ? validateProjectileMotionConfig(projectileConfig)
    : { valid: true, errors: [] };

  const updateParam = (key: keyof ProjectileMotionConfig, val: number) => {
    setProjectileConfig({
      ...projectileConfig,
      [key]: val,
      launchAngle: experiment?.id === "horizontal_projectile" ? 0 : (key === "launchAngle" ? val : projectileConfig.launchAngle),
      airResistance: 0,
    });
  };

  const handleLaunch = () => {
    if (isConnected && validation.valid) {
      setSelectedExperiment("projectile_motion");
      navigate("/physics/lab");
    }
  };

  return (
    <div className="experiment-detail-page">
      <main className="experiment-detail-container">
        {/* BACK NAVIGATION */}
        <Link to="/physics/experiments" className="experiment-detail-back">
          <ArrowLeft size={15} />
          Back to Experiments
        </Link>

        {/* HERO SECTION */}
        <header className="experiment-detail-hero">
          <div className="hero-meta-bar">
            <span className="experiment-category-badge">
              <span>{getCategorySymbol(experiment.category)}</span>
              {experiment.categoryName}
            </span>

            <span className={`difficulty-badge difficulty-${experiment.difficulty}`}>
              <Gauge size={12} />
              {experiment.difficulty.charAt(0).toUpperCase() + experiment.difficulty.slice(1)}
            </span>

            <span className="time-badge">
              <Clock3 size={12} />
              {experiment.estimatedTime}
            </span>

            <span
              className={`experiment-status-badge ${
                isConnected ? "status-badge-connected" : "status-badge-soon"
              }`}
            >
              {isConnected ? (
                <>
                  <CheckCircle2 size={13} />
                  Connected Simulator
                </>
              ) : (
                <>
                  <Clock3 size={13} />
                  Coming Soon
                </>
              )}
            </span>
          </div>

          <h1 className="experiment-detail-title">{experiment.name}</h1>
          <p className="experiment-detail-description">{experiment.description}</p>

          <div className="hero-cta-bar">
            <button
              type="button"
              onClick={handleLaunch}
              disabled={!isConnected || !validation.valid}
              className={`launch-button hero-launch-btn ${
                !isConnected || !validation.valid ? "disabled" : ""
              }`}
            >
              {isConnected ? (
                <>
                  <Play size={16} />
                  Try This Experiment →
                </>
              ) : (
                <>
                  <Clock3 size={16} />
                  Simulator Coming Soon
                </>
              )}
            </button>
          </div>
        </header>

        {/* EDUCATIONAL VIDEO EXPERIENCE SECTION */}
        <section className="preview-section-wrapper">
          <div className="section-header">
            <div className="section-title">
              <Sparkles size={16} />
              <span>Educational Video Explainer</span>
            </div>
            <p className="section-subtitle">
              Watch key physical concepts in action before launching into the interactive 3D laboratory.
            </p>
          </div>

          <ExperimentVideoPlayer
            video={experiment.video}
            experimentName={experiment.name}
            categoryName={experiment.categoryName}
          />
        </section>

        {/* WHAT'S HAPPENING VISUAL BREAKDOWN */}
        <section className="whats-happening-section">
          <div className="section-header">
            <div className="section-title">
              <Compass size={16} />
              <span>What's Happening in This Experiment?</span>
            </div>
            <p className="section-subtitle">
              Visual breakdown of the underlying physical mechanism.
            </p>
          </div>

          <div className="whats-happening-grid">
            <div className="concept-step-card">
              <div className="step-number">01</div>
              <div className="step-content">
                <h4>Initial Launch Vector</h4>
                <p>
                  Object is launched at speed v₀. Horizontal velocity remains constant in ideal conditions due to zero horizontal net force.
                </p>
              </div>
            </div>

            <div className="concept-step-card">
              <div className="step-number">02</div>
              <div className="step-content">
                <h4>Gravitational Acceleration</h4>
                <p>
                  Uniform acceleration (g = 9.81 m/s²) continuously accelerates the object downward, increasing vertical speed over time.
                </p>
              </div>
            </div>

            <div className="concept-step-card">
              <div className="step-number">03</div>
              <div className="step-content">
                <h4>Parabolic Arc Trajectory</h4>
                <p>
                  Superposition of orthogonal constant horizontal speed and accelerated vertical fall produces a parabolic trajectory curve.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CONTENT NAVIGATION TABS */}
        <nav className="detail-tabs-bar" role="tablist" aria-label="Experiment Content Sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "overview"}
            className={`tab-item ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <BookOpen size={14} />
            <span>Overview</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "theory"}
            className={`tab-item ${activeTab === "theory" ? "active" : ""}`}
            onClick={() => setActiveTab("theory")}
          >
            <Layers size={14} />
            <span>Theory</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "how_it_works"}
            className={`tab-item ${activeTab === "how_it_works" ? "active" : ""}`}
            onClick={() => setActiveTab("how_it_works")}
          >
            <HelpCircle size={14} />
            <span>How It Works</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "variables"}
            className={`tab-item ${activeTab === "variables" ? "active" : ""}`}
            onClick={() => setActiveTab("variables")}
          >
            <Sliders size={14} />
            <span>Key Variables</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "applications"}
            className={`tab-item ${activeTab === "applications" ? "active" : ""}`}
            onClick={() => setActiveTab("applications")}
          >
            <Globe size={14} />
            <span>Applications</span>
          </button>

          {isConnected && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "setup"}
              className={`tab-item ${activeTab === "setup" ? "active" : ""}`}
              onClick={() => setActiveTab("setup")}
            >
              <Sliders size={14} />
              <span>Setup & Parameters</span>
            </button>
          )}
        </nav>

        {/* TAB PANELS */}
        <div className="tab-panel-container">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="overview-tab-grid">
              {/* OBJECTIVES CARD */}
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <CheckCircle2 size={15} />
                  <span>Learning Objectives</span>
                </div>

                <ul className="explore-list">
                  {experiment.objectives.map((obj, idx) => (
                    <li key={idx} className="explore-item">
                      <div className="explore-item-icon">
                        <Check size={16} />
                      </div>
                      <div className="explore-item-text">
                        <strong>Objective {idx + 1}</strong>
                        <span>{obj}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {/* KEY VARIABLES CARD */}
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <Sliders size={15} />
                  <span>Key Physical Variables</span>
                </div>

                <div className="variables-mini-grid">
                  {experiment.keyVariables.map((variable) => (
                    <div key={variable.name} className="variable-mini-card">
                      <div className="variable-mini-header">
                        <span className="variable-name">{variable.name}</span>
                        {variable.symbol && (
                          <span className="variable-symbol-badge">{variable.symbol}</span>
                        )}
                      </div>
                      <p className="variable-desc">{variable.description}</p>
                      {variable.unit && (
                        <span className="variable-unit-badge">Unit: {variable.unit}</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* REAL WORLD APPLICATIONS CARD */}
              <section className="experiment-detail-card full-width-card">
                <div className="experiment-detail-card-header">
                  <Globe size={15} />
                  <span>Real-World Applications</span>
                </div>

                <div className="applications-grid">
                  {experiment.realWorldApplications.map((app, idx) => (
                    <div key={idx} className="application-card">
                      <div className="app-card-icon">
                        <Globe size={18} />
                      </div>
                      <span>{app}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: THEORY */}
          {activeTab === "theory" && (
            <div className="tab-panel-single">
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <Layers size={15} />
                  <span>Theoretical Background</span>
                </div>

                <div className="theory-content">
                  <p className="theory-text">{experiment.theory}</p>

                  <div className="formula-callout-box">
                    <h5>Kinematic Equations of Motion</h5>
                    <div className="formula-list">
                      <code>x(t) = v₀ · t</code>
                      <code>y(t) = y₀ - ½ · g · t²</code>
                      <code>vᵧ(t) = -g · t</code>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: HOW IT WORKS */}
          {activeTab === "how_it_works" && (
            <div className="tab-panel-single">
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <HelpCircle size={15} />
                  <span>How It Works in VERTEX Lab</span>
                </div>

                <div className="how-it-works-content">
                  <p className="how-it-works-text">{experiment.howItWorks}</p>

                  <div className="workflow-steps">
                    <div className="wf-step">
                      <span className="wf-step-num">1</span>
                      <div>
                        <strong>Configure Parameters</strong>
                        <span>Set initial velocity v₀, height y₀, and gravity g in the setup panel.</span>
                      </div>
                    </div>

                    <div className="wf-step">
                      <span className="wf-step-num">2</span>
                      <div>
                        <strong>Execute 3D Simulation</strong>
                        <span>Launch the physics engine to step fixed-timestep Rapier dynamics in real-time.</span>
                      </div>
                    </div>

                    <div className="wf-step">
                      <span className="wf-step-num">3</span>
                      <div>
                        <strong>Analyze Telemetry</strong>
                        <span>Inspect real-time position/velocity graphs, measure range & flight time, and export CSV logs.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: KEY VARIABLES */}
          {activeTab === "variables" && (
            <div className="tab-panel-single">
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <Sliders size={15} />
                  <span>Comprehensive Variable Definitions</span>
                </div>

                <div className="variables-full-grid">
                  {experiment.keyVariables.map((variable) => (
                    <div key={variable.name} className="variable-full-card">
                      <div className="variable-full-header">
                        <span className="var-full-name">{variable.name}</span>
                        <div className="var-badges">
                          {variable.symbol && (
                            <span className="variable-symbol-badge">{variable.symbol}</span>
                          )}
                          {variable.unit && (
                            <span className="variable-unit-badge">{variable.unit}</span>
                          )}
                        </div>
                      </div>
                      <p className="var-full-desc">{variable.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: APPLICATIONS */}
          {activeTab === "applications" && (
            <div className="tab-panel-single">
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <Globe size={15} />
                  <span>Practical Engineering & Physical Applications</span>
                </div>

                <div className="applications-list-full">
                  {experiment.realWorldApplications.map((app, idx) => (
                    <div key={idx} className="application-full-item">
                      <div className="app-item-number">{idx + 1}</div>
                      <div className="app-item-text">{app}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 6: SETUP & PARAMETERS */}
          {activeTab === "setup" && isConnected && (
            <div className="tab-panel-single">
              <section className="experiment-detail-card">
                <div className="experiment-detail-card-header">
                  <Sliders size={15} />
                  <span>Interactive Setup & Parameters</span>
                </div>

                <div className="interactive-param-group">
                  <SliderControlItem
                    label="Initial Velocity"
                    value={projectileConfig.initialVelocity}
                    min={0}
                    max={50}
                    step={1}
                    unit="m/s"
                    onChange={(val) => updateParam("initialVelocity", val)}
                  />

                  <SliderControlItem
                    label="Launch Height"
                    value={projectileConfig.initialHeight}
                    min={0}
                    max={20}
                    step={0.5}
                    unit="m"
                    onChange={(val) => updateParam("initialHeight", val)}
                  />

                  <SliderControlItem
                    label="Gravity"
                    value={projectileConfig.gravity}
                    min={0.1}
                    max={20}
                    step={0.01}
                    unit="m/s²"
                    onChange={(val) => updateParam("gravity", val)}
                  />

                  <SliderControlItem
                    label="Mass"
                    value={projectileConfig.mass}
                    min={0.1}
                    max={10}
                    step={0.1}
                    unit="kg"
                    onChange={(val) => updateParam("mass", val)}
                  />

                  <div className="fixed-param-item">
                    <span className="fixed-param-label">Launch Angle</span>
                    <span className="fixed-param-badge">0° (Fixed for Horizontal Projectile)</span>
                  </div>

                  <div className="fixed-param-item">
                    <span className="fixed-param-label">Air Resistance</span>
                    <span className="fixed-param-badge">0 (Ideal / No Drag)</span>
                  </div>

                  {!validation.valid && (
                    <div className="validation-error-box">
                      {validation.errors.map((err) => (
                        <span key={err.field}>{err.message}</span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* PRIMARY ACTION BAR */}
        <footer className="experiment-action-bar">
          <div className="experiment-action-info">
            <h4>{experiment.name}</h4>
            <p>
              {isConnected
                ? "Interactive 3D simulation engine connected & ready."
                : "Simulation model pending release."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLaunch}
            disabled={!isConnected || !validation.valid}
            className={`launch-button ${!isConnected || !validation.valid ? "disabled" : ""}`}
          >
            {isConnected ? (
              <>
                <Play size={16} />
                Try This Experiment →
              </>
            ) : (
              <>
                <Clock3 size={16} />
                Coming Soon
              </>
            )}
          </button>
        </footer>
      </main>
    </div>
  );
}
