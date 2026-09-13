import { Atom, Compass, Layers, Sparkles } from "lucide-react";
import type { ExperimentPreview as ExperimentPreviewType } from "../../../modules/experiments/experimentRegistry";

interface GenericPreviewProps {
  preview: ExperimentPreviewType;
  experimentName: string;
  categoryName: string;
}

export default function GenericPreview({
  preview,
  experimentName,
  categoryName,
}: GenericPreviewProps) {
  return (
    <div className="concept-preview-card generic-preview-card">
      <div className="generic-preview-header">
        <div className="generic-preview-badge">
          <Sparkles size={14} />
          <span>Educational Concept Schema</span>
        </div>
        <span className="generic-preview-type">{preview.type.toUpperCase()}</span>
      </div>

      <div className="generic-preview-body">
        <div className="generic-preview-illustration">
          <div className="schema-ring ring-outer" />
          <div className="schema-ring ring-inner" />
          <div className="schema-icon-box">
            {preview.type === "inclined_plane" ? (
              <Compass size={32} />
            ) : preview.type === "pendulum" ? (
              <Layers size={32} />
            ) : (
              <Atom size={32} />
            )}
          </div>
        </div>

        <div className="generic-preview-details">
          <h3>{experimentName}</h3>
          <p className="generic-preview-desc">{preview.description}</p>

          <div className="generic-preview-tags">
            <span className="preview-tag">
              <strong>Category:</strong> {categoryName}
            </span>
            <span className="preview-tag">
              <strong>Model Type:</strong> {preview.type}
            </span>
            <span className="preview-tag status-tag">
              <strong>Status:</strong> Concept Architecture Ready
            </span>
          </div>
        </div>
      </div>

      <div className="preview-caption-bar generic-caption">
        <span>
          💡 Interactive 3D preview modules for this category are being constructed. Full simulator access will unlock upon model verification.
        </span>
      </div>
    </div>
  );
}
