import { useState } from "react";
import { calculateProjectileMeasurements } from "../../modules/physics/calculations/projectileMotion";
import { createProjectileMotionExperiment } from "../../modules/physics/validation/experimentValidator";
import type {
  ProjectileMotionConfig,
  ProjectileMotionExperiment,
  ProjectileMotionMeasurements,
  ValidationError,
} from "../../modules/physics/types/experiment";

interface ProjectileConfigurationPanelProps {
  initialConfig: ProjectileMotionConfig;
  onPrepared: (
    experiment: ProjectileMotionExperiment,
    measurements: ProjectileMotionMeasurements,
  ) => void;
  onInvalid: () => void;
}

const fieldLabels: Record<keyof ProjectileMotionConfig, string> = {
  mass: "Mass (kg)",
  initialVelocity: "Initial velocity (m/s)",
  launchAngle: "Launch angle (degrees)",
  gravity: "Gravity (m/s²)",
  initialHeight: "Initial height (m)",
  airResistance: "Air resistance",
};

export default function ProjectileConfigurationPanel({
  initialConfig,
  onPrepared,
  onInvalid,
}: ProjectileConfigurationPanelProps) {
  const [config, setConfig] = useState<ProjectileMotionConfig>(initialConfig);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [measurements, setMeasurements] = useState<ProjectileMotionMeasurements>();

  const updateField = (field: keyof ProjectileMotionConfig, value: string) => {
    setConfig((current) => ({ ...current, [field]: Number(value) }));
    setErrors([]);
    setMeasurements(undefined);
    onInvalid();
  };

  const prepareExperiment = () => {
    const result = createProjectileMotionExperiment(config);
    if (!result.valid || !result.experiment) {
      setErrors(result.errors);
      setMeasurements(undefined);
      onInvalid();
      return;
    }

    const nextMeasurements = calculateProjectileMeasurements(result.experiment);
    setErrors([]);
    setMeasurements(nextMeasurements);
    onPrepared(result.experiment, nextMeasurements);
  };

  return (
    <section
      style={{
        position: "absolute",
        bottom: 20,
        left: 20,
        width: 280,
        padding: 16,
        background: "white",
        borderRadius: 10,
        color: "black",
      }}
    >
      <h2>Projectile configuration</h2>
      {Object.entries(config).map(([field, value]) => {
        const typedField = field as keyof ProjectileMotionConfig;
        const fieldError = errors.find((error) => error.field === typedField);
        return (
          <label key={field} style={{ display: "block", marginBottom: 8 }}>
            {fieldLabels[typedField]}
            <input
              type="number"
              value={value}
              onChange={(event) => updateField(typedField, event.target.value)}
              style={{ display: "block", width: "100%", boxSizing: "border-box" }}
            />
            {fieldError ? <span style={{ color: "crimson" }}>{fieldError.message}</span> : null}
          </label>
        );
      })}
      <button type="button" onClick={prepareExperiment}>
        Validate and prepare
      </button>
      {measurements ? (
        <dl>
          <dt>Flight time</dt>
          <dd>{measurements.flight_time.toFixed(3)} s</dd>
          <dt>Maximum height</dt>
          <dd>{measurements.maximum_height.toFixed(3)} m</dd>
          <dt>Horizontal range</dt>
          <dd>{measurements.maximum_range.toFixed(3)} m</dd>
          <dt>Maximum velocity</dt>
          <dd>{measurements.maximum_velocity.toFixed(3)} m/s</dd>
        </dl>
      ) : null}
    </section>
  );
}