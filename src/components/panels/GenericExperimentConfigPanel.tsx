import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useMemo } from "react";
import { useUIStore } from "../../stores/uiStore";
import {
  getDefaultConfigForExperiment,
  getSchemaForExperiment,
  type ConfigFieldDefinition,
} from "../../modules/experiments/experimentConfigSchemas";
import { validateGenericExperimentConfig } from "../../modules/physics/validation/genericValidator";

function formatValue(value: number | boolean, step?: number) {
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (step === undefined) return String(value);
  const decimals = step >= 1 ? 0 : Math.min(4, Math.max(1, String(step).split(".")[1]?.length ?? 1));
  return value.toFixed(decimals);
}

function Field({
  field,
  value,
  onChange,
  disabled,
}: {
  field: ConfigFieldDefinition;
  value: number | boolean;
  onChange: (value: number | boolean) => void;
  disabled: boolean;
}) {
  if (field.type === "boolean") {
    return (
      <label className="generic-config-toggle-row">
        <span>
          <strong>{field.label}</strong>
          <small>{field.description}</small>
        </span>
        <input
          type="checkbox"
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
      </label>
    );
  }

  const numericValue = typeof value === "number" ? value : Number(field.default);
  const hasRange = field.min !== undefined && field.max !== undefined && field.min !== field.max;

  return (
    <div className="generic-config-field">
      <div className="generic-config-field-head">
        <div>
          <strong>{field.label}</strong>
          <small>{field.description}</small>
        </div>
        <span>
          {formatValue(numericValue, field.step)} {field.unit ?? ""}
        </span>
      </div>
      <div className="generic-config-inputs">
        {hasRange && (
          <input
            aria-label={`${field.label} slider`}
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={numericValue}
            disabled={disabled}
            onChange={(event) => onChange(Number(event.target.value))}
          />
        )}
        <input
          aria-label={field.label}
          type="number"
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={numericValue}
          disabled={disabled}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(next);
          }}
        />
      </div>
    </div>
  );
}

export default function GenericExperimentConfigPanel() {
  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const genericConfig = useUIStore((state) => state.genericConfig);
  const setGenericConfig = useUIStore((state) => state.setGenericConfig);
  const simulationRunning = useUIStore((state) => state.simulationRunning);
  const simulationCompleted = useUIStore((state) => state.simulationCompleted);

  const schema = useMemo(() => getSchemaForExperiment(selectedExperiment), [selectedExperiment]);
  const validation = useMemo(
    () => validateGenericExperimentConfig(selectedExperiment, genericConfig),
    [selectedExperiment, genericConfig],
  );

  const reset = () => setGenericConfig(getDefaultConfigForExperiment(selectedExperiment));

  return (
    <div className="contextual-card generic-config-panel">
      <div className="contextual-card-title">
        <SlidersHorizontal size={13} />
        <span>Setup Parameters</span>
        <button type="button" className="generic-config-reset" onClick={reset} disabled={simulationRunning} title="Reset parameters">
          <RotateCcw size={12} />
        </button>
      </div>

      <div className="generic-config-list">
        {schema.fields.map((field) => {
          const configuredValue = genericConfig[field.name];
          const fieldValue: number | boolean =
            typeof configuredValue === "number" || typeof configuredValue === "boolean"
              ? configuredValue
              : field.default;

          return (
          <Field
            key={field.name}
            field={field}
            value={fieldValue}
            disabled={simulationRunning}
            onChange={(value) => setGenericConfig({ ...genericConfig, [field.name]: value })}
          />
          );
        })}
      </div>

      {!validation.valid && (
        <div className="generic-config-error" role="alert">
          {validation.errors[0]?.message ?? "Check the experiment parameters."}
        </div>
      )}

      {simulationCompleted && validation.valid && (
        <div className="generic-config-success">Run completed. Change a value or press Run Again to repeat.</div>
      )}
    </div>
  );
}
