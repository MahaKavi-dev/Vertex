import type { ExperimentType } from "../../src/modules/physics/types/genericExperiment";

/** Genuine runtime gaps pending M2/M4 telemetry or scenario completion fixes. */
export const knownFailing: readonly ExperimentType[] = [
  "falling_object", "different_masses",
  "work_done", "potential_to_kinetic", "spring_potential", "elastic_collision", "inelastic_collision", "ball_vs_wall",
  "uniform_circular_motion", "rotational_motion", "torque_and_balance", "lever_experiment",
  "spring_mass_oscillator", "simple_pendulum", "damped_oscillation", "wave_motion",
];
