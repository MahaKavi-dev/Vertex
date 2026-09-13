import { Play, Pause, RotateCcw } from "lucide-react";

interface PreviewControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  label?: string;
}

export default function PreviewControls({
  isPlaying,
  onTogglePlay,
  onReset,
  label = "Concept Visualizer",
}: PreviewControlsProps) {
  return (
    <div className="preview-controls-bar">
      <div className="preview-controls-info">
        <span className="preview-indicator-dot" />
        <span className="preview-controls-label">{label}</span>
      </div>

      <div className="preview-controls-actions">
        <button
          type="button"
          onClick={onTogglePlay}
          className="preview-btn primary-preview-btn"
          aria-label={isPlaying ? "Pause Preview Animation" : "Play Preview Animation"}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          <span>{isPlaying ? "Pause" : "Play Concept"}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="preview-btn secondary-preview-btn"
          aria-label="Reset Concept Animation"
          title="Reset Animation"
        >
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
