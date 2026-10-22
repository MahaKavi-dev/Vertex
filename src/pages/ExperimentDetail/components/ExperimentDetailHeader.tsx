import {
  CheckCircle2,
  Clock3,
  Gauge,
  Play,
} from "lucide-react";
import type { ExperimentDefinition } from "../../../modules/experiments/experimentRegistry";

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

export default function ExperimentDetailHeader({
  experiment,
  isConnected,
  isValid,
  onLaunch,
}: {
  experiment: ExperimentDefinition;
  isConnected: boolean;
  isValid: boolean;
  onLaunch: () => void;
}) {
  return (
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
          onClick={onLaunch}
          disabled={!isConnected || !isValid}
          className={`launch-button hero-launch-btn ${
            !isConnected || !isValid ? "disabled" : ""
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
  );
}
