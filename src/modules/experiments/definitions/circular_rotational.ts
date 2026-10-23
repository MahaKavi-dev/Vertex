import type { ExperimentDefinition } from '../experimentRegistry.types';

export const circular_rotationalExperiments: readonly ExperimentDefinition[] = [
  {
    id: "uniform_circular_motion",
    name: "Uniform Circular Motion",
    description: "Study motion of an object moving in a circular path.",
    category: "circular_rotational",
    categoryName: "Circular & Rotational",
    order: 18,
    status: "connected",
    available: true,
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Constant speed motion along a circular path. Inward centripetal acceleration a_c = v² / r is driven by centripetal force F_c = m v² / r.",
    objectives: [
      "Observe centripetal acceleration vector pointing toward rotation center.",
      "Analyze relationship between rotation radius r, orbital speed v, and force F_c.",
      "Understand tangential velocity direction vector changes.",
    ],
    howItWorks:
      "A mass tethered by string rotates in a horizontal circle at constant angular velocity ω, displaying centripetal force arrows.",
    keyVariables: [
      {
        name: "Orbital Radius",
        symbol: "r",
        description: "Distance from rotation axis",
        unit: "m",
      },
      {
        name: "Linear Speed",
        symbol: "v",
        description: "Tangential orbital speed",
        unit: "m/s",
      },
      {
        name: "Centripetal Force",
        symbol: "F_c",
        description: "Inward tension force",
        unit: "N",
      },
    ],
    realWorldApplications: [
      "Satellite low-Earth orbital mechanics.",
      "Highway banked curve design.",
      "Centrifuge separation technology.",
    ],
    preview: {
      type: "generic",
      description: "Circular orbit centripetal vector visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Rotational dynamics analogous to linear motion: rotational inertia I, angular acceleration α, and torque τ = I α.",
    objectives: [
      "Compare moment of inertia for disks, rings, and spheres.",
      "Graph angular displacement, velocity, and acceleration over time.",
      "Observe angular momentum conservation when moment of inertia shifts.",
    ],
    howItWorks:
      "A rotating disk speeds up under applied torque, comparing acceleration profiles across different mass distribution geometries.",
    keyVariables: [
      {
        name: "Moment of Inertia",
        symbol: "I",
        description: "Resistance to rotational acceleration",
        unit: "kg·m²",
      },
      {
        name: "Angular Velocity",
        symbol: "ω",
        description: "Rotational speed",
        unit: "rad/s",
      },
      {
        name: "Applied Torque",
        symbol: "τ",
        description: "Rotational twisting force",
        unit: "N·m",
      },
    ],
    realWorldApplications: [
      "Flywheel energy storage systems.",
      "Figure skater spin velocity control.",
      "Turbine and motor rotor design.",
    ],
    preview: {
      type: "generic",
      description: "Rotating disk moment of inertia visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Rotational equilibrium conditions: Net torque Στ = 0 and net force ΣF = 0 about any pivot point (τ = r F sin θ).",
    objectives: [
      "Balance a see-saw beam using unequal masses placed at varied distances.",
      "Calculate net torque for clockwise vs counter-clockwise forces.",
      "Verify equilibrium condition Στ = 0.",
    ],
    howItWorks:
      "Place weight blocks on a pivoted beam to achieve rotational balance by adjusting distance r from fulcrum.",
    keyVariables: [
      {
        name: "Mass 1 Distance",
        symbol: "r₁",
        description: "Lever arm length for mass 1",
        unit: "m",
      },
      {
        name: "Mass 2 Distance",
        symbol: "r₂",
        description: "Lever arm length for mass 2",
        unit: "m",
      },
      {
        name: "Net Torque",
        symbol: "Στ",
        description: "Sum of rotational moments",
        unit: "N·m",
      },
    ],
    realWorldApplications: [
      "Construction tower crane balance counterweights.",
      "See-saw playground mechanics.",
      "Beam balance scale measurement.",
    ],
    preview: {
      type: "generic",
      description: "Pivoted beam torque balance visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Mechanical advantage of class 1, 2, and 3 levers (MA = Effort Arm / Load Arm = F_load / F_effort).",
    objectives: [
      "Measure ideal mechanical advantage for different fulcrum positions.",
      "Compare effort force required across Class 1, 2, and 3 lever setups.",
      "Verify work conservation (Work_in = Work_out) despite force magnification.",
    ],
    howItWorks:
      "Shift fulcrum position along a rigid lever bar to lift heavy loads with reduced input effort force.",
    keyVariables: [
      {
        name: "Effort Arm",
        symbol: "d_e",
        description: "Distance from fulcrum to effort",
        unit: "m",
      },
      {
        name: "Load Arm",
        symbol: "d_l",
        description: "Distance from fulcrum to load",
        unit: "m",
      },
      {
        name: "Mechanical Advantage",
        symbol: "MA",
        description: "Force multiplier ratio",
        unit: "-",
      },
    ],
    realWorldApplications: [
      "Crowbars, scissors, and wheelbarrows.",
      "Human musculoskeletal movement levers.",
      "Pry bars and heavy machinery lifts.",
    ],
    preview: {
      type: "generic",
      description: "Lever mechanical advantage visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  }
];
