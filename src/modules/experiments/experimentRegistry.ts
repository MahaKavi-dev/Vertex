import type { ExperimentType } from "../physics/types/genericExperiment";

export type ExperimentCategory =
  | "kinematics"
  | "dynamics"
  | "inclined_plane"
  | "work_energy_power"
  | "momentum_collisions"
  | "circular_rotational"
  | "oscillations_waves";

export type ExperimentStatus =
  | "connected"
  | "ui_ready"
  | "coming_soon";

export interface ExperimentDefinition {
  id: ExperimentType | string;
  name: string;
  description: string;
  category: ExperimentCategory;
  categoryName: string;
  order: number;
  status: ExperimentStatus;
  available?: boolean;
}

export const EXPERIMENT_REGISTRY: readonly ExperimentDefinition[] = [
  // ─────────────────────────────────────────
  // 1. KINEMATICS & PROJECTILE MOTION
  // ─────────────────────────────────────────
  {
    id: "horizontal_projectile",
    name: "Horizontal Projectile",
    description: "Study projectile motion with horizontal initial velocity.",
    category: "kinematics",
    categoryName: "Kinematics & Projectile Motion",
    order: 1,
    status: "connected",
    available: true,
  },
  {
    id: "angled_projectile",
    name: "Angled Projectile",
    description: "Explore projectile motion at different launch angles.",
    category: "kinematics",
    categoryName: "Kinematics & Projectile Motion",
    order: 2,
    status: "connected",
    available: true,
  },
  {
    id: "vertical_throw",
    name: "Vertical Throw",
    description: "Analyze the motion of an object thrown vertically upward.",
    category: "kinematics",
    categoryName: "Kinematics & Projectile Motion",
    order: 3,
    status: "connected",
    available: true,
  },
  {
    id: "elevated_projectile",
    name: "Elevated Projectile",
    description: "Study projectile motion launched from an elevated position.",
    category: "kinematics",
    categoryName: "Kinematics & Projectile Motion",
    order: 4,
    status: "connected",
    available: true,
  },

  // ─────────────────────────────────────────
  // 2. NEWTONIAN DYNAMICS
  // ─────────────────────────────────────────
  {
    id: "falling_object",
    name: "Falling Object",
    description: "Study the motion of an object under gravitational acceleration.",
    category: "dynamics",
    categoryName: "Newtonian Dynamics",
    order: 5,
    status: "connected",
    available: true,
  },
  {
    id: "constant_force",
    name: "Constant Force",
    description: "Explore the effect of a constant force on an object's motion.",
    category: "dynamics",
    categoryName: "Newtonian Dynamics",
    order: 6,
    status: "connected",
    available: true,
  },
  {
    id: "different_masses",
    name: "Different Masses",
    description: "Compare motion for objects with different masses.",
    category: "dynamics",
    categoryName: "Newtonian Dynamics",
    order: 7,
    status: "connected",
    available: true,
  },
  {
    id: "opposing_forces",
    name: "Opposing Forces",
    description: "Explore the effect of forces acting in opposite directions.",
    category: "dynamics",
    categoryName: "Newtonian Dynamics",
    order: 8,
    status: "connected",
    available: true,
  },

  // ─────────────────────────────────────────
  // 3. INCLINED PLANE
  // ─────────────────────────────────────────
  {
    id: "frictionless_incline",
    name: "Frictionless Incline",
    description: "Study motion along an inclined surface without friction.",
    category: "inclined_plane",
    categoryName: "Inclined Plane",
    order: 9,
    status: "connected",
    available: true,
  },
  {
    id: "incline_with_friction",
    name: "Incline with Friction",
    description: "Explore motion on an inclined surface with friction.",
    category: "inclined_plane",
    categoryName: "Inclined Plane",
    order: 10,
    status: "connected",
    available: true,
  },
  {
    id: "critical_angle",
    name: "Critical Angle",
    description: "Determine the critical angle for motion on an inclined surface.",
    category: "inclined_plane",
    categoryName: "Inclined Plane",
    order: 11,
    status: "connected",
    available: true,
  },

  // ─────────────────────────────────────────
  // 4. WORK, ENERGY & POWER
  // ─────────────────────────────────────────
  {
    id: "work_done",
    name: "Work Done",
    description: "Investigate the relationship between force, displacement, and work.",
    category: "work_energy_power",
    categoryName: "Work, Energy & Power",
    order: 12,
    status: "connected",
    available: true,
  },
  {
    id: "potential_to_kinetic",
    name: "Potential → Kinetic",
    description: "Explore the conversion of potential energy into kinetic energy.",
    category: "work_energy_power",
    categoryName: "Work, Energy & Power",
    order: 13,
    status: "connected",
    available: true,
  },
  {
    id: "spring_potential",
    name: "Spring Potential",
    description: "Study energy stored in a compressed or stretched spring.",
    category: "work_energy_power",
    categoryName: "Work, Energy & Power",
    order: 14,
    status: "connected",
    available: true,
  },

  // ─────────────────────────────────────────
  // 5. MOMENTUM & COLLISIONS
  // ─────────────────────────────────────────
  {
    id: "elastic_collision",
    name: "Elastic Collision",
    description: "Explore conservation of momentum and kinetic energy.",
    category: "momentum_collisions",
    categoryName: "Momentum & Collisions",
    order: 15,
    status: "connected",
    available: true,
  },
  {
    id: "inelastic_collision",
    name: "Inelastic Collision",
    description: "Study collisions where kinetic energy is not conserved.",
    category: "momentum_collisions",
    categoryName: "Momentum & Collisions",
    order: 16,
    status: "connected",
    available: true,
  },
  {
    id: "ball_vs_wall",
    name: "Ball vs Wall",
    description: "Analyze the collision of a moving ball with a wall.",
    category: "momentum_collisions",
    categoryName: "Momentum & Collisions",
    order: 17,
    status: "connected",
    available: true,
  },

  // ─────────────────────────────────────────
  // 6. CIRCULAR & ROTATIONAL
  // ─────────────────────────────────────────
  {
    id: "uniform_circular_motion",
    name: "Uniform Circular Motion",
    description: "Study motion of an object moving in a circular path.",
    category: "circular_rotational",
    categoryName: "Circular & Rotational",
    order: 18,
    status: "connected",
    available: true,
  },
  {
    id: "rotational_motion",
    name: "Rotational Motion",
    description: "Explore angular motion and rotational dynamics.",
    category: "circular_rotational",
    categoryName: "Circular & Rotational",
    order: 19,
    status: "connected",
    available: true,
  },
  {
    id: "torque_and_balance",
    name: "Torque and Balance",
    description: "Investigate torque and rotational equilibrium.",
    category: "circular_rotational",
    categoryName: "Circular & Rotational",
    order: 20,
    status: "connected",
    available: true,
  },
  {
    id: "lever_experiment",
    name: "Lever Experiment",
    description: "Explore mechanical advantage and torque using a lever.",
    category: "circular_rotational",
    categoryName: "Circular & Rotational",
    order: 21,
    status: "connected",
    available: true,
  },

  // ─────────────────────────────────────────
  // 7. OSCILLATIONS & WAVES
  // ─────────────────────────────────────────
  {
    id: "spring_mass_oscillator",
    name: "Spring-Mass Oscillator",
    description: "Study periodic motion using a spring-mass system.",
    category: "oscillations_waves",
    categoryName: "Oscillations & Waves",
    order: 22,
    status: "connected",
    available: true,
  },
  {
    id: "simple_pendulum",
    name: "Simple Pendulum",
    description: "Explore periodic motion of a simple pendulum.",
    category: "oscillations_waves",
    categoryName: "Oscillations & Waves",
    order: 23,
    status: "connected",
    available: true,
  },
  {
    id: "damped_oscillation",
    name: "Damped Oscillation",
    description: "Study oscillations with gradually decreasing amplitude.",
    category: "oscillations_waves",
    categoryName: "Oscillations & Waves",
    order: 24,
    status: "connected",
    available: true,
  },
  {
    id: "wave_motion",
    name: "Wave Motion",
    description: "Explore propagation of waves and their properties.",
    category: "oscillations_waves",
    categoryName: "Oscillations & Waves",
    order: 25,
    status: "connected",
    available: true,
  },
];

export function getExperimentDefinition(
  id: string,
): ExperimentDefinition | undefined {
  return EXPERIMENT_REGISTRY.find((experiment) => experiment.id === id);
}

export function getExperimentsByCategory(
  category: ExperimentCategory,
): ExperimentDefinition[] {
  return EXPERIMENT_REGISTRY.filter(
    (experiment) => experiment.category === category,
  ).sort((a, b) => a.order - b.order);
}

export const EXPERIMENT_CATEGORIES = [
  {
    id: "kinematics",
    name: "Kinematics & Projectile Motion",
    count: 4,
  },
  {
    id: "dynamics",
    name: "Newtonian Dynamics",
    count: 4,
  },
  {
    id: "inclined_plane",
    name: "Inclined Plane",
    count: 3,
  },
  {
    id: "work_energy_power",
    name: "Work, Energy & Power",
    count: 3,
  },
  {
    id: "momentum_collisions",
    name: "Momentum & Collisions",
    count: 3,
  },
  {
    id: "circular_rotational",
    name: "Circular & Rotational",
    count: 4,
  },
  {
    id: "oscillations_waves",
    name: "Oscillations & Waves",
    count: 4,
  },
] as const;

export type ExperimentId = ExperimentType | string;