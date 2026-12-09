import { EXPERIMENT_CONFIG_SCHEMAS } from "../experiments/experimentConfigSchemas";
import type { ExperimentType } from "./types/genericExperiment";
import type { TimeSeries } from "./types/timeSeries";
import { calculateAnalyticalResults } from "./calculations/analyticalEngine";

export type ExperimentEngine = "rapier" | "rk4" | "direct";
export type SettingClassification = "affects" | "neutral" | "locked";
export interface ExperimentSettingSpec {
  name: string;
  classification: SettingClassification;
  neutralReason?: string;
  lockedValue?: number | boolean;
}
export interface ExperimentMeasurementSpec {
  id: string;
  label: string;
  unit: string;
  extract: (timeSeries: TimeSeries) => number | undefined;
  theory: (configuration: Record<string, unknown>) => number | undefined;
  tolerance: number;
}
export interface ExperimentSpec {
  id: ExperimentType;
  engine: ExperimentEngine;
  settings: readonly ExperimentSettingSpec[];
  endCondition: string;
  measurements: readonly ExperimentMeasurementSpec[];
}

const ids = [
  "horizontal_projectile", "angled_projectile", "vertical_throw", "elevated_projectile",
  "falling_object", "constant_force", "different_masses", "opposing_forces",
  "frictionless_incline", "incline_with_friction", "critical_angle", "work_done",
  "potential_to_kinetic", "spring_potential", "elastic_collision", "inelastic_collision",
  "ball_vs_wall", "uniform_circular_motion", "rotational_motion", "torque_and_balance",
  "lever_experiment", "spring_mass_oscillator", "simple_pendulum", "damped_oscillation", "wave_motion",
] as const satisfies readonly ExperimentType[];
const rk4 = new Set<ExperimentType>(["uniform_circular_motion", "rotational_motion", "spring_mass_oscillator", "simple_pendulum", "damped_oscillation"]);
const direct = new Set<ExperimentType>(["wave_motion"]);

const extractors: Record<string, (series: TimeSeries) => number | undefined> = {
  flight_time: (series) => series.events.find((event) => event.type === "landing")?.time ?? series.duration,
  maximum_range: (series) => series.snapshots.at(-1)?.distance,
  distance_traveled: (series) => series.snapshots.at(-1)?.distance,
  displacement: (series) => series.snapshots.at(-1)?.distance,
  maximum_height: (series) => Math.max(...series.snapshots.map((snapshot) => snapshot.height)),
  maximum_velocity: (series) => Math.max(...series.snapshots.map((snapshot) => snapshot.speed)),
  impact_speed: (series) => series.snapshots.at(-1)?.speed,
  impact_velocity: (series) => series.snapshots.at(-1)?.speed,
  final_velocity: (series) => series.snapshots.at(-1)?.speed,
};

function createSpec(id: ExperimentType): ExperimentSpec {
  const schema = EXPERIMENT_CONFIG_SCHEMAS[id];
  const settings = (schema?.fields ?? []).map((field): ExperimentSettingSpec => ({
    name: field.name,
    classification: field.locked ? "locked" : field.neutralReason ? "neutral" : "affects",
    ...(field.neutralReason ? { neutralReason: field.neutralReason } : {}),
    ...(field.locked ? { lockedValue: field.default } : {}),
  }));
  const measurements = schema ? calculateAnalyticalResults(id, schema.defaultConfig).map((measurement) => ({
    id: measurement.id,
    label: measurement.label,
    unit: measurement.unit,
    extract: extractors[measurement.id] ?? (() => undefined),
    theory: (configuration: Record<string, unknown>) => calculateAnalyticalResults(id, configuration).find((item) => item.id === measurement.id)?.value,
    tolerance: id === "work_done" || id === "spring_potential" ? 0.03 : 0.02,
  })) : [];
  return { id, engine: direct.has(id) ? "direct" : rk4.has(id) ? "rk4" : "rapier", settings, endCondition: "The configured experiment completion event or duration is reached.", measurements };
}

export const experimentSpecs: Readonly<Record<ExperimentType, ExperimentSpec>> = Object.fromEntries(ids.map((id) => [id, createSpec(id)])) as Record<ExperimentType, ExperimentSpec>;
export const experimentSpecIds = ids;
