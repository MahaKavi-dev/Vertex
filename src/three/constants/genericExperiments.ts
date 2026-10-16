export const GENERIC_EXPERIMENTS = new Set([
  "falling_object",
  "constant_force",
  "different_masses",
  "opposing_forces",
  "frictionless_incline",
  "incline_with_friction",
  "critical_angle",
  "work_done",
  "potential_to_kinetic",
  "spring_potential",
  "elastic_collision",
  "inelastic_collision",
  "ball_vs_wall",
  "uniform_circular_motion",
  "rotational_motion",
  "torque_and_balance",
  "lever_experiment",
  "spring_mass_oscillator",
  "simple_pendulum",
  "damped_oscillation",
  "wave_motion",
]);

export function isGenericExperiment(experimentId: string): boolean {
  return GENERIC_EXPERIMENTS.has(experimentId);
}
