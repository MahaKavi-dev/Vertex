import { ArrowRight, CheckCircle2, Clock3, Gauge } from "lucide-react";
import { Link } from "react-router-dom";
import { experimentScenarioRegistry } from "../../../physics/scenarios/scenarioRegistry";
import type { ExperimentDefinition } from "../../../modules/experiments/experimentRegistry";

interface ExperimentCardProps {
  experiment: ExperimentDefinition;
}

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

function CardVisualPreview({ previewType }: { previewType: string }) {
  if (previewType === "projectile") {
    return (
      <svg className="card-visual-svg" viewBox="0 0 160 80" fill="none">
        {/* Ground Line */}
        <line x1="10" y1="70" x2="150" y2="70" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeDasharray="4 4" />
        {/* Elevation Platform */}
        <rect x="15" y="40" width="12" height="30" fill="rgba(59, 130, 246, 0.2)" stroke="rgba(59, 130, 246, 0.4)" strokeWidth="1" />
        {/* Parabolic Trajectory Arc */}
        <path d="M 21 40 Q 80 20 140 70" stroke="#3b82f6" strokeWidth="2.5" strokeDasharray="3 3" fill="none" />
        {/* Ball */}
        <circle cx="80" cy="35" r="5" fill="#38bdf8" />
        {/* Velocity Vector Arrow */}
        <line x1="80" y1="35" x2="105" y2="35" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrow-head)" />
      </svg>
    );
  }

  if (previewType === "inclined_plane") {
    return (
      <svg className="card-visual-svg" viewBox="0 0 160 80" fill="none">
        {/* Incline Triangle */}
        <polygon points="20,70 140,70 140,25" fill="rgba(59, 130, 246, 0.1)" stroke="rgba(59, 130, 246, 0.3)" strokeWidth="1.5" />
        {/* Sliding Block */}
        <rect x="70" y="40" width="16" height="12" transform="rotate(-20 78 46)" fill="#38bdf8" />
      </svg>
    );
  }

  if (previewType === "pendulum") {
    return (
      <svg className="card-visual-svg" viewBox="0 0 160 80" fill="none">
        {/* Pivot ceiling */}
        <line x1="50" y1="10" x2="110" y2="10" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
        {/* String */}
        <line x1="80" y1="10" x2="105" y2="55" stroke="rgba(59, 130, 246, 0.6)" strokeWidth="1.5" />
        {/* Bob */}
        <circle cx="105" cy="55" r="7" fill="#38bdf8" />
        {/* Swing Arc */}
        <path d="M 55 58 Q 80 65 105 55" stroke="rgba(59, 130, 246, 0.3)" strokeWidth="1" strokeDasharray="2 2" fill="none" />
      </svg>
    );
  }

  return (
    <svg className="card-visual-svg" viewBox="0 0 160 80" fill="none">
      <circle cx="80" cy="40" r="24" stroke="rgba(59, 130, 246, 0.25)" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="80" cy="40" r="10" fill="rgba(59, 130, 246, 0.15)" stroke="#3b82f6" strokeWidth="1.5" />
      <circle cx="98" cy="28" r="4" fill="#38bdf8" />
    </svg>
  );
}

export default function ExperimentCard({ experiment }: ExperimentCardProps) {
  const isConnected =
    experimentScenarioRegistry.has(experiment.id) ||
    experiment.status === "connected" ||
    experiment.simulator.available === true;

  return (
    <Link
      to={`/physics/experiments/${experiment.id}`}
      className={`experiment-card ${isConnected ? "card-connected" : "card-upcoming"}`}
      aria-label={`Explore ${experiment.name} experiment details`}
    >
      <div className="experiment-card-visual">
        <CardVisualPreview previewType={experiment.preview.type} />

        <span className="experiment-card-symbol">
          {getCategorySymbol(experiment.category)}
        </span>

        <span
          className={`experiment-status ${
            isConnected
              ? "experiment-status-connected"
              : "experiment-status-soon"
          }`}
        >
          {isConnected ? (
            <>
              <CheckCircle2 size={11} />
              Available
            </>
          ) : (
            <>
              <Clock3 size={11} />
              Coming Soon
            </>
          )}
        </span>
      </div>

      <div className="experiment-card-body">
        <div className="card-tags-row">
          <span className={`card-difficulty-badge diff-${experiment.difficulty}`}>
            <Gauge size={10} />
            {experiment.difficulty.charAt(0).toUpperCase() + experiment.difficulty.slice(1)}
          </span>
          <span className="card-time-tag">
            <Clock3 size={10} />
            {experiment.estimatedTime}
          </span>
        </div>

        <h3 className="card-title">{experiment.name}</h3>
        <p className="card-description">{experiment.description}</p>

        <span className="experiment-card-action">
          <span>{isConnected ? "Explore Concept" : "View Overview"}</span>
          <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}