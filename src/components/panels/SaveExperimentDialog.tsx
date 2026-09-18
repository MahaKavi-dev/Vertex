import { useEffect, useState } from "react";
import { X, Save } from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import { validateProjectileMotionConfig } from "../../modules/physics/validation/experimentValidator";

interface SaveExperimentDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function SaveExperimentDialog({
  open,
  onClose,
}: SaveExperimentDialogProps) {
  const config = useUIStore((state) => state.projectileConfig);
  const storedName = useUIStore((state) => state.experimentName);
  const storedDescription = useUIStore((state) => state.experimentDescription);
  const setExperimentName = useUIStore((state) => state.setExperimentName);
  const setExperimentDescription = useUIStore(
    (state) => state.setExperimentDescription
  );
  const simulationCompleted = useUIStore(
    (state) => state.simulationCompleted
  );
  const simulationMeasurements = useUIStore(
    (state) => state.simulationMeasurements
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // The dialog uses the existing Zustand draft directly. This avoids a
  // synchronous state reset inside an effect when the dialog opens.
  const name = storedName || "";
  const description = storedDescription || "";

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) {
        setError("");
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, saving]);

  if (!open) return null;

  const handleSave = async () => {
    const trimmedName = name.trim();
    const validation = validateProjectileMotionConfig(config);

    if (!trimmedName) {
      setError("Enter an experiment name.");
      return;
    }

    if (!validation.valid) {
      setError("Fix the experiment configuration before saving.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const { saveExperiment } = await import("../../lib/experiments");
      const savedExp = await saveExperiment(
        trimmedName,
        description.trim(),
        "projectile_motion",
        config as unknown as Record<string, unknown>
      );

      if (
          simulationCompleted &&
          simulationMeasurements.length > 0 &&
          savedExp?.id
        ) {
          const { saveCompletedRun } = await import("../../lib/runs");

          const experiment = {
            experiment: "projectile_motion" as const,
            version: "1.0" as const,
            mass: config.mass,
            initialVelocity: config.initialVelocity,
            launchAngle: config.launchAngle,
            gravity: config.gravity,
            initialHeight: config.initialHeight,
            airResistance: config.airResistance,
          };

          await saveCompletedRun(
            savedExp.id,
            experiment,
            simulationMeasurements,
            config as unknown as Record<string, unknown>
          );
        }

      setExperimentName(trimmedName);
      setExperimentDescription(description.trim());

      window.dispatchEvent(new CustomEvent("vertex:experiments-updated"));
      onClose();
    } catch (saveError) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : (saveError as { message?: string })?.message || "";

      if (
        message.toLowerCase().includes("authenticated") ||
        message.toLowerCase().includes("auth session")
      ) {
        setError("Please log in to save experiments to your account.");
      } else if (message.includes("supabaseUrl is required")) {
        setError("Cloud save isn't available yet. Please configure Supabase.");
      } else {
        setError(message || "Failed to save experiment.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-experiment-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          setError("");
          onClose();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 300,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background: "rgba(2, 6, 23, 0.55)",
        backdropFilter: "blur(5px)",
      }}
    >
      <div
        style={{
          width: "min(460px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          borderRadius: "12px",
          background: "var(--vx-surface)",
          border: "1px solid var(--vx-border)",
          boxShadow: "0 24px 80px rgba(0, 0, 0, 0.35)",
          color: "var(--vx-text)",
        }}
      >
        <div
          style={{
            padding: "16px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid var(--vx-border)",
          }}
        >
          <div>
            <h2
              id="save-experiment-title"
              style={{
                margin: 0,
                fontSize: "15px",
                fontWeight: 700,
              }}
            >
              Save Experiment
            </h2>
            <p
              style={{
                margin: "4px 0 0",
                color: "var(--vx-text-muted)",
                fontSize: "10px",
              }}
            >
              Save the current projectile configuration to your library.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
                if (!saving) {
                  setError("");
                  onClose();
                }
              }}
            disabled={saving}
            aria-label="Close save dialog"
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "var(--vx-radius-sm)",
              border: "1px solid var(--vx-border)",
              background: "transparent",
              color: "var(--vx-text-muted)",
              cursor: saving ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={15} />
          </button>
        </div>

        <div style={{ padding: "18px" }}>
          <label
            htmlFor="save-experiment-name"
            style={{
              display: "block",
              marginBottom: "6px",
              color: "var(--vx-text-muted)",
              fontSize: "11px",
              fontWeight: 600,
            }}
          >
            Experiment Name *
          </label>
          <input
            id="save-experiment-name"
            autoFocus
            type="text"
            value={name}
            onChange={(event) => {
              setExperimentName(event.target.value);
              setError("");
            }}
            placeholder="e.g. 45° Projectile Test"
            style={{
              width: "100%",
              boxSizing: "border-box",
              height: "38px",
              padding: "0 10px",
              borderRadius: "var(--vx-radius-sm)",
              border: "1px solid var(--vx-border)",
              background: "var(--vx-input-bg)",
              color: "var(--vx-text)",
              outline: "none",
              fontSize: "12px",
            }}
          />

          <label
            htmlFor="save-experiment-description"
            style={{
              display: "block",
              margin: "14px 0 6px",
              color: "var(--vx-text-muted)",
              fontSize: "11px",
              fontWeight: 600,
            }}
          >
            Description
          </label>
          <textarea
            id="save-experiment-description"
            value={description}
            onChange={(event) => {
              setExperimentDescription(event.target.value);
              setError("");
            }}
            placeholder="What are you testing?"
            rows={4}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "9px 10px",
              borderRadius: "var(--vx-radius-sm)",
              border: "1px solid var(--vx-border)",
              background: "var(--vx-input-bg)",
              color: "var(--vx-text)",
              outline: "none",
              fontSize: "12px",
              lineHeight: 1.5,
              resize: "vertical",
            }}
          />

          {error && (
            <div
              role="alert"
              style={{
                marginTop: "12px",
                padding: "9px 10px",
                borderRadius: "var(--vx-radius-sm)",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                color: "#f87171",
                fontSize: "10px",
                lineHeight: 1.5,
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "8px",
              marginTop: "18px",
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (!saving) {
                  setError("");
                  onClose();
                }
              }}
              disabled={saving}
              style={{
                height: "36px",
                padding: "0 14px",
                borderRadius: "var(--vx-radius-sm)",
                border: "1px solid var(--vx-border)",
                background: "transparent",
                color: "var(--vx-text-muted)",
                fontSize: "11px",
                fontWeight: 600,
                cursor: saving ? "not-allowed" : "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              style={{
                height: "36px",
                padding: "0 14px",
                borderRadius: "var(--vx-radius-sm)",
                border: "none",
                background: "var(--vx-primary)",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 700,
                cursor: saving ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                opacity: saving ? 0.7 : 1,
              }}
            >
              <Save size={13} />
              {saving ? "Saving..." : "Save Experiment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
