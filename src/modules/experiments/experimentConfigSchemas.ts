import type { ExperimentType } from "../physics/types/genericExperiment";

export interface ConfigFieldDefinition {
  name: string;
  label: string;
  unit?: string;
  type: "number" | "boolean";
  default: number | boolean;
  min?: number;
  max?: number;
  step?: number;
  description: string;
  locked?: boolean;
  neutralReason?: string;
}

export interface ExperimentConfigSchema {
  experimentId: ExperimentType;
  fields: ConfigFieldDefinition[];
  defaultConfig: Record<string, number | boolean>;
}

export const EXPERIMENT_CONFIG_SCHEMAS: Record<string, ExperimentConfigSchema> = {
  // 1. Horizontal Projectile
  horizontal_projectile: {
    experimentId: "horizontal_projectile",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Object mass" },
      { name: "initialVelocity", label: "Initial Velocity", unit: "m/s", type: "number", default: 20, min: 0, max: 200, step: 1, description: "Horizontal launch speed" },
      { name: "launchAngle", label: "Launch Angle", unit: "°", type: "number", default: 0, min: 0, max: 0, step: 0, description: "Horizontal angle (0°)" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravitational acceleration" },
      { name: "initialHeight", label: "Initial Height", unit: "m", type: "number", default: 10, min: 0, max: 500, step: 0.5, description: "Launch height above ground" },
      { name: "airResistance", label: "Air Resistance", unit: "", type: "number", default: 0, min: 0, max: 0, step: 0, description: "Air drag coefficient" },
    ],
    defaultConfig: { mass: 2, initialVelocity: 20, launchAngle: 0, gravity: 9.81, initialHeight: 10, airResistance: 0 },
  },

  // 2. Angled Projectile
  angled_projectile: {
    experimentId: "angled_projectile",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Object mass" },
      { name: "initialVelocity", label: "Initial Velocity", unit: "m/s", type: "number", default: 25, min: 0, max: 200, step: 1, description: "Launch speed" },
      { name: "launchAngle", label: "Launch Angle", unit: "°", type: "number", default: 45, min: 0, max: 90, step: 1, description: "Launch angle" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravitational acceleration" },
      { name: "initialHeight", label: "Initial Height", unit: "m", type: "number", default: 0, min: 0, max: 500, step: 0.5, description: "Launch height" },
      { name: "airResistance", label: "Air Resistance", unit: "", type: "number", default: 0, min: 0, max: 0, step: 0, description: "Air drag coefficient" },
    ],
    defaultConfig: { mass: 2, initialVelocity: 25, launchAngle: 45, gravity: 9.81, initialHeight: 0, airResistance: 0 },
  },

  // 3. Vertical Throw
  vertical_throw: {
    experimentId: "vertical_throw",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Object mass" },
      { name: "initialVelocity", label: "Upward Velocity", unit: "m/s", type: "number", default: 30, min: 0, max: 200, step: 1, description: "Vertical initial velocity" },
      { name: "launchAngle", label: "Launch Angle", unit: "°", type: "number", default: 90, min: 90, max: 90, step: 0, description: "Vertical angle (90°)" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravitational acceleration" },
      { name: "initialHeight", label: "Initial Height", unit: "m", type: "number", default: 0, min: 0, max: 500, step: 0.5, description: "Starting height" },
      { name: "airResistance", label: "Air Resistance", unit: "", type: "number", default: 0, min: 0, max: 0, step: 0, description: "Air drag coefficient" },
    ],
    defaultConfig: { mass: 2, initialVelocity: 30, launchAngle: 90, gravity: 9.81, initialHeight: 0, airResistance: 0 },
  },

  // 4. Elevated Projectile
  elevated_projectile: {
    experimentId: "elevated_projectile",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Object mass" },
      { name: "initialVelocity", label: "Initial Velocity", unit: "m/s", type: "number", default: 20, min: 0, max: 200, step: 1, description: "Launch speed" },
      { name: "launchAngle", label: "Launch Angle", unit: "°", type: "number", default: 30, min: 0, max: 90, step: 1, description: "Launch angle" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravitational acceleration" },
      { name: "initialHeight", label: "Initial Height", unit: "m", type: "number", default: 15, min: 0.1, max: 500, step: 0.5, description: "Elevated height" },
      { name: "airResistance", label: "Air Resistance", unit: "", type: "number", default: 0, min: 0, max: 0, step: 0, description: "Air drag coefficient" },
    ],
    defaultConfig: { mass: 2, initialVelocity: 20, launchAngle: 30, gravity: 9.81, initialHeight: 15, airResistance: 0 },
  },

  // 5. Falling Object
  falling_object: {
    experimentId: "falling_object",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 5, min: 0.1, max: 500, step: 0.1, description: "Object mass" },
      { name: "initialHeight", label: "Initial Height", unit: "m", type: "number", default: 20, min: 0, max: 1000, step: 0.5, description: "Drop height" },
      { name: "initialVelocity", label: "Initial Velocity", unit: "m/s", type: "number", default: 0, min: 0, max: 100, step: 0.5, description: "Initial downward speed" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravitational acceleration" },
    ],
    defaultConfig: { mass: 5, initialHeight: 20, initialVelocity: 0, gravity: 9.81 },
  },

  // 6. Constant Force
  constant_force: {
    experimentId: "constant_force",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 10, min: 0.1, max: 500, step: 0.5, description: "Object mass" },
      { name: "appliedForce", label: "Applied Force", unit: "N", type: "number", default: 50, min: 0, max: 2000, step: 1, description: "Applied horizontal force" },
      { name: "duration", label: "Duration", unit: "s", type: "number", default: 5, min: 0.1, max: 60, step: 0.1, description: "Force duration" },
      { name: "friction", label: "Friction Coeff.", unit: "", type: "number", default: 0, min: 0, max: 1, step: 0.01, description: "Friction coefficient" },
    ],
    defaultConfig: { mass: 10, appliedForce: 50, duration: 5, friction: 0 },
  },

  // 7. Different Masses
  different_masses: {
    experimentId: "different_masses",
    fields: [
      { name: "mass1", label: "Mass 1", unit: "kg", type: "number", default: 2, min: 0.1, max: 200, step: 0.1, description: "First object mass" },
      { name: "mass2", label: "Mass 2", unit: "kg", type: "number", default: 10, min: 0.1, max: 200, step: 0.1, description: "Second object mass" },
      { name: "initialHeight", label: "Height", unit: "m", type: "number", default: 20, min: 0, max: 500, step: 0.5, description: "Drop height for both" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravity" },
    ],
    defaultConfig: { mass1: 2, mass2: 10, initialHeight: 20, gravity: 9.81 },
  },

  // 8. Opposing Forces
  opposing_forces: {
    experimentId: "opposing_forces",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 5, min: 0.1, max: 200, step: 0.1, description: "Object mass" },
      { name: "force1", label: "Forward Force (F1)", unit: "N", type: "number", default: 100, min: 0, max: 1000, step: 1, description: "Forward pulling force" },
      { name: "force2", label: "Opposing Force (F2)", unit: "N", type: "number", default: 40, min: 0, max: 1000, step: 1, description: "Opposing pulling force" },
      { name: "duration", label: "Duration", unit: "s", type: "number", default: 4, min: 0.1, max: 30, step: 0.1, description: "Simulation duration" },
    ],
    defaultConfig: { mass: 5, force1: 100, force2: 40, duration: 4 },
  },

  // 9. Frictionless Incline
  frictionless_incline: {
    experimentId: "frictionless_incline",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 5, min: 0.1, max: 100, step: 0.1, description: "Block mass" },
      { name: "angle", label: "Incline Angle", unit: "°", type: "number", default: 30, min: 1, max: 89, step: 1, description: "Angle of incline" },
      { name: "length", label: "Incline Length", unit: "m", type: "number", default: 10, min: 0.5, max: 200, step: 0.5, description: "Distance down incline" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravity" },
      { name: "friction", label: "Friction", unit: "", type: "number", default: 0, min: 0, max: 0, step: 0, description: "Zero friction" },
    ],
    defaultConfig: { mass: 5, angle: 30, length: 10, gravity: 9.81, friction: 0 },
  },

  // 10. Incline with Friction
  incline_with_friction: {
    experimentId: "incline_with_friction",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 5, min: 0.1, max: 100, step: 0.1, description: "Block mass" },
      { name: "angle", label: "Incline Angle", unit: "°", type: "number", default: 35, min: 1, max: 89, step: 1, description: "Angle of incline" },
      { name: "length", label: "Incline Length", unit: "m", type: "number", default: 10, min: 0.5, max: 200, step: 0.5, description: "Incline length" },
      { name: "friction", label: "Kinetic Friction", unit: "", type: "number", default: 0.2, min: 0, max: 1.5, step: 0.01, description: "Coefficient of kinetic friction" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravity" },
    ],
    defaultConfig: { mass: 5, angle: 35, length: 10, friction: 0.2, gravity: 9.81 },
  },

  // 11. Critical Angle
  critical_angle: {
    experimentId: "critical_angle",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Block mass" },
      { name: "staticFriction", label: "Static Friction (μs)", unit: "", type: "number", default: 0.5, min: 0, max: 2.0, step: 0.01, description: "Coefficient of static friction" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravity" },
    ],
    defaultConfig: { mass: 2, staticFriction: 0.5, gravity: 9.81 },
  },

  // 12. Work Done
  work_done: {
    experimentId: "work_done",
    fields: [
      { name: "force", label: "Applied Force", unit: "N", type: "number", default: 100, min: 0, max: 5000, step: 5, description: "Force magnitude" },
      { name: "distance", label: "Displacement", unit: "m", type: "number", default: 10, min: 0, max: 500, step: 0.5, description: "Distance moved" },
      { name: "angle", label: "Force Angle", unit: "°", type: "number", default: 0, min: 0, max: 90, step: 1, description: "Angle relative to motion" },
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Block mass" },
    ],
    defaultConfig: { force: 100, distance: 10, angle: 0, mass: 2 },
  },

  // 13. Potential → Kinetic
  potential_to_kinetic: {
    experimentId: "potential_to_kinetic",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 3, min: 0.1, max: 100, step: 0.1, description: "Object mass" },
      { name: "initialHeight", label: "Drop Height", unit: "m", type: "number", default: 15, min: 0.1, max: 500, step: 0.5, description: "Initial potential height" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravity" },
    ],
    defaultConfig: { mass: 3, initialHeight: 15, gravity: 9.81 },
  },

  // 14. Spring Potential
  spring_potential: {
    experimentId: "spring_potential",
    fields: [
      { name: "springConstant", label: "Spring Constant (k)", unit: "N/m", type: "number", default: 200, min: 1, max: 5000, step: 10, description: "Stiffness of spring" },
      { name: "displacement", label: "Compression/Stretch (x)", unit: "m", type: "number", default: 0.5, min: 0.01, max: 5, step: 0.01, description: "Displacement from equilibrium" },
      { name: "mass", label: "Block Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 50, step: 0.1, description: "Mass launched by spring" },
    ],
    defaultConfig: { springConstant: 200, displacement: 0.5, mass: 2 },
  },

  // 15. Elastic Collision
  elastic_collision: {
    experimentId: "elastic_collision",
    fields: [
      { name: "mass1", label: "Mass 1", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Mass of sphere 1" },
      { name: "velocity1", label: "Velocity 1", unit: "m/s", type: "number", default: 10, min: -100, max: 100, step: 0.5, description: "Initial velocity of sphere 1" },
      { name: "mass2", label: "Mass 2", unit: "kg", type: "number", default: 4, min: 0.1, max: 100, step: 0.1, description: "Mass of sphere 2" },
      { name: "velocity2", label: "Velocity 2", unit: "m/s", type: "number", default: 0, min: -100, max: 100, step: 0.5, description: "Initial velocity of sphere 2" },
      { name: "restitution", label: "Restitution (e)", unit: "", type: "number", default: 1.0, min: 1.0, max: 1.0, step: 0, description: "Perfect elasticity (e=1.0)" },
    ],
    defaultConfig: { mass1: 2, velocity1: 10, mass2: 4, velocity2: 0, restitution: 1.0 },
  },

  // 16. Inelastic Collision
  inelastic_collision: {
    experimentId: "inelastic_collision",
    fields: [
      { name: "mass1", label: "Mass 1", unit: "kg", type: "number", default: 3, min: 0.1, max: 100, step: 0.1, description: "Mass of sphere 1" },
      { name: "velocity1", label: "Velocity 1", unit: "m/s", type: "number", default: 12, min: -100, max: 100, step: 0.5, description: "Initial velocity of sphere 1" },
      { name: "mass2", label: "Mass 2", unit: "kg", type: "number", default: 3, min: 0.1, max: 100, step: 0.1, description: "Mass of sphere 2" },
      { name: "velocity2", label: "Velocity 2", unit: "m/s", type: "number", default: 0, min: -100, max: 100, step: 0.5, description: "Initial velocity of sphere 2" },
      { name: "restitution", label: "Restitution (e)", unit: "", type: "number", default: 0.0, min: 0.0, max: 0.99, step: 0.05, description: "Coefficient of restitution (e=0 for perfectly inelastic)" },
    ],
    defaultConfig: { mass1: 3, velocity1: 12, mass2: 3, velocity2: 0, restitution: 0.0 },
  },

  // 17. Ball vs Wall
  ball_vs_wall: {
    experimentId: "ball_vs_wall",
    fields: [
      { name: "mass", label: "Ball Mass", unit: "kg", type: "number", default: 1.5, min: 0.1, max: 50, step: 0.1, description: "Mass of ball" },
      { name: "initialVelocity", label: "Impact Velocity", unit: "m/s", type: "number", default: 15, min: 0.1, max: 150, step: 0.5, description: "Speed towards wall" },
      { name: "restitution", label: "Restitution", unit: "", type: "number", default: 0.8, min: 0.0, max: 1.0, step: 0.05, description: "Bounciness factor" },
    ],
    defaultConfig: { mass: 1.5, initialVelocity: 15, restitution: 0.8 },
  },

  // 18. Uniform Circular Motion
  uniform_circular_motion: {
    experimentId: "uniform_circular_motion",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 2, min: 0.1, max: 100, step: 0.1, description: "Object mass" },
      { name: "radius", label: "Path Radius (r)", unit: "m", type: "number", default: 5, min: 0.2, max: 50, step: 0.1, description: "Circular orbit radius" },
      { name: "speed", label: "Tangential Speed (v)", unit: "m/s", type: "number", default: 10, min: 0.1, max: 100, step: 0.5, description: "Speed along circle" },
    ],
    defaultConfig: { mass: 2, radius: 5, speed: 10 },
  },

  // 19. Rotational Motion
  rotational_motion: {
    experimentId: "rotational_motion",
    fields: [
      { name: "inertia", label: "Moment of Inertia (I)", unit: "kg·m²", type: "number", default: 4, min: 0.01, max: 500, step: 0.1, description: "Rotational inertia" },
      { name: "torque", label: "Applied Torque (τ)", unit: "N·m", type: "number", default: 20, min: 0, max: 1000, step: 1, description: "Net torque applied" },
      { name: "duration", label: "Duration", unit: "s", type: "number", default: 5, min: 0.1, max: 60, step: 0.1, description: "Application duration" },
    ],
    defaultConfig: { inertia: 4, torque: 20, duration: 5 },
  },

  // 20. Torque and Balance
  torque_and_balance: {
    experimentId: "torque_and_balance",
    fields: [
      { name: "mass1", label: "Left Mass (m1)", unit: "kg", type: "number", default: 4, min: 0.1, max: 100, step: 0.1, description: "Mass on left arm" },
      { name: "distance1", label: "Left Arm Distance (d1)", unit: "m", type: "number", default: 3, min: 0.1, max: 20, step: 0.1, description: "Distance from fulcrum" },
      { name: "mass2", label: "Right Mass (m2)", unit: "kg", type: "number", default: 6, min: 0.1, max: 100, step: 0.1, description: "Mass on right arm" },
      { name: "distance2", label: "Right Arm Distance (d2)", unit: "m", type: "number", default: 2, min: 0.1, max: 20, step: 0.1, description: "Distance from fulcrum" },
    ],
    defaultConfig: { mass1: 4, distance1: 3, mass2: 6, distance2: 2 },
  },

  // 21. Lever Experiment
  lever_experiment: {
    experimentId: "lever_experiment",
    fields: [
      { name: "effortArm", label: "Effort Arm Length", unit: "m", type: "number", default: 4, min: 0.1, max: 20, step: 0.1, description: "Effort distance to fulcrum" },
      { name: "loadArm", label: "Load Arm Length", unit: "m", type: "number", default: 1, min: 0.1, max: 20, step: 0.1, description: "Load distance to fulcrum" },
      { name: "loadForce", label: "Load Resistance Force", unit: "N", type: "number", default: 200, min: 1, max: 5000, step: 5, description: "Load force to lift" },
      { name: "effortForce", label: "Effort Force", unit: "N", type: "number", default: 50, min: 0, max: 5000, step: 5, description: "Applied effort force" },
    ],
    defaultConfig: { effortArm: 4, loadArm: 1, loadForce: 200, effortForce: 50 },
  },

  // 22. Spring-Mass Oscillator
  spring_mass_oscillator: {
    experimentId: "spring_mass_oscillator",
    fields: [
      { name: "mass", label: "Oscillator Mass", unit: "kg", type: "number", default: 2, min: 0.01, max: 100, step: 0.1, description: "Attached mass" },
      { name: "springConstant", label: "Spring Constant (k)", unit: "N/m", type: "number", default: 100, min: 0.1, max: 5000, step: 5, description: "Spring stiffness" },
      { name: "amplitude", label: "Initial Amplitude", unit: "m", type: "number", default: 0.5, min: 0.01, max: 10, step: 0.05, description: "Initial stretch offset" },
    ],
    defaultConfig: { mass: 2, springConstant: 100, amplitude: 0.5 },
  },

  // 23. Simple Pendulum
  simple_pendulum: {
    experimentId: "simple_pendulum",
    fields: [
      { name: "length", label: "Pendulum Length (L)", unit: "m", type: "number", default: 2, min: 0.05, max: 50, step: 0.05, description: "Rod/string length" },
      { name: "mass", label: "Bob Mass", unit: "kg", type: "number", default: 1, min: 0.01, max: 50, step: 0.1, description: "Mass of pendulum bob" },
      { name: "initialAngle", label: "Release Angle", unit: "°", type: "number", default: 15, min: 1, max: 80, step: 1, description: "Initial angular deflection" },
      { name: "gravity", label: "Gravity", unit: "m/s²", type: "number", default: 9.81, min: 0.1, max: 50, step: 0.01, description: "Gravity" },
    ],
    defaultConfig: { length: 2, mass: 1, initialAngle: 15, gravity: 9.81 },
  },

  // 24. Damped Oscillation
  damped_oscillation: {
    experimentId: "damped_oscillation",
    fields: [
      { name: "mass", label: "Mass", unit: "kg", type: "number", default: 1, min: 0.01, max: 100, step: 0.1, description: "Oscillator mass" },
      { name: "springConstant", label: "Spring Constant (k)", unit: "N/m", type: "number", default: 80, min: 0.1, max: 5000, step: 5, description: "Spring stiffness" },
      { name: "dampingCoefficient", label: "Damping (b)", unit: "N·s/m", type: "number", default: 1.5, min: 0.01, max: 50, step: 0.1, description: "Damping coefficient" },
      { name: "initialDisplacement", label: "Initial Offset", unit: "m", type: "number", default: 1.0, min: 0.01, max: 5, step: 0.05, description: "Initial displacement" },
    ],
    defaultConfig: { mass: 1, springConstant: 80, dampingCoefficient: 1.5, initialDisplacement: 1.0 },
  },

  // 25. Wave Motion
  wave_motion: {
    experimentId: "wave_motion",
    fields: [
      { name: "frequency", label: "Wave Frequency (f)", unit: "Hz", type: "number", default: 2, min: 0.1, max: 50, step: 0.1, description: "Oscillation frequency" },
      { name: "amplitude", label: "Wave Amplitude (A)", unit: "m", type: "number", default: 0.5, min: 0.01, max: 5, step: 0.05, description: "Peak displacement" },
      { name: "wavelength", label: "Wavelength (λ)", unit: "m", type: "number", default: 4, min: 0.1, max: 100, step: 0.5, description: "Spatial wavelength" },
    ],
    defaultConfig: { frequency: 2, amplitude: 0.5, wavelength: 4 },
  },
};

// Aliases for legacy projectile motion
EXPERIMENT_CONFIG_SCHEMAS.projectile_motion = EXPERIMENT_CONFIG_SCHEMAS.angled_projectile;

const neutralMassExperiments = new Set([
  "horizontal_projectile", "angled_projectile", "vertical_throw", "elevated_projectile",
  "falling_object", "different_masses", "simple_pendulum",
]);
for (const schema of Object.values(EXPERIMENT_CONFIG_SCHEMAS)) {
  for (const field of schema.fields) {
    if (field.min !== undefined && field.max !== undefined && field.min === field.max) field.locked = true;
    if (field.name === "mass" && neutralMassExperiments.has(schema.experimentId)) {
      field.neutralReason = "Mass does not change ideal motion without air resistance.";
    }
  }
}

export function getSchemaForExperiment(experimentId: string): ExperimentConfigSchema {
  return EXPERIMENT_CONFIG_SCHEMAS[experimentId] ?? EXPERIMENT_CONFIG_SCHEMAS.angled_projectile;
}

export function hasExperimentConfigSchema(experimentId: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXPERIMENT_CONFIG_SCHEMAS, experimentId);
}

export function getDefaultConfigForExperiment(experimentId: string): Record<string, number | boolean> {
  const schema = getSchemaForExperiment(experimentId);
  return { ...schema.defaultConfig };
}
