import type { ExperimentDefinition } from '../experimentRegistry.types';

export const inclined_planeExperiments: readonly ExperimentDefinition[] = [
  {
    id: "frictionless_incline",
    name: "Frictionless Incline",
    description: "Study motion along an inclined surface without friction.",
    category: "inclined_plane",
    categoryName: "Inclined Plane",
    order: 9,
    status: "connected",
    available: true,
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Gravitational force decomposition on an inclined surface. Acceleration down a frictionless ramp equals a = g sin(θ).",
    objectives: [
      "Decompose gravity into parallel (g sin θ) and normal (g cos θ) components.",
      "Measure ramp acceleration as a function of incline angle θ.",
      "Verify mass independence of frictionless slope acceleration.",
    ],
    howItWorks:
      "A block slides down a smooth incline of angle θ. Component force arrows illustrate parallel acceleration and normal force balance.",
    keyVariables: [
      {
        name: "Incline Angle",
        symbol: "θ",
        description: "Ramp angle above horizontal",
        unit: "°",
      },
      {
        name: "Block Mass",
        symbol: "m",
        description: "Mass of sliding block",
        unit: "kg",
      },
      {
        name: "Ramp Length",
        symbol: "L",
        description: "Distance along inclined surface",
        unit: "m",
      },
    ],
    realWorldApplications: [
      "Roller coaster initial drop calculations.",
      "Wheelchair ramp gradient design.",
      "Gravity-feed conveyor chutes.",
    ],
    preview: {
      type: "inclined_plane",
      description: "3D ramp slider with force component vector overlays.",
      enabled: false,
    },
    simulator: {
      type: "inclined_plane",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Interactions between normal force, static friction (μ_s), kinetic friction (μ_k), and gravitational slope force down an incline.",
    objectives: [
      "Distinguish static friction threshold from kinetic sliding friction.",
      "Calculate net acceleration down a ramp: a = g (sin θ - μ_k cos θ).",
      "Observe friction force dependence on normal force N = m g cos θ.",
    ],
    howItWorks:
      "Adjust ramp angle and surface friction coefficients to observe whether the block remains stationary or accelerates downward.",
    keyVariables: [
      {
        name: "Incline Angle",
        symbol: "θ",
        description: "Slope angle relative to horizon",
        unit: "°",
      },
      {
        name: "Static Friction Coeff.",
        symbol: "μ_s",
        description: "Threshold coefficient to initiate movement",
        unit: "-",
      },
      {
        name: "Kinetic Friction Coeff.",
        symbol: "μ_k",
        description: "Sliding resistance coefficient",
        unit: "-",
      },
    ],
    realWorldApplications: [
      "Highway ramp safety and icy road gradient design.",
      "Conveyor belt material retention limits.",
      "Rockslide and avalanche stability analysis.",
    ],
    preview: {
      type: "inclined_plane",
      description: "Frictional ramp sliding visualizer.",
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "15 mins",
    theory:
      "Determining the critical angle θ_c at which static friction is overcome by gravity: tan(θ_c) = μ_s.",
    objectives: [
      "Determine the critical slip angle where sliding begins.",
      "Calculate static friction coefficient μ_s from measured angle θ_c.",
      "Analyze force equilibrium right at the threshold of breakaway motion.",
    ],
    howItWorks:
      "Gradually increase the ramp angle until the block breaks away from static friction, recording the exact critical tilt angle.",
    keyVariables: [
      {
        name: "Critical Angle",
        symbol: "θ_c",
        description: "Breakaway incline angle",
        unit: "°",
      },
      {
        name: "Static Friction Coeff.",
        symbol: "μ_s",
        description: "Surface static friction coefficient",
        unit: "-",
      },
    ],
    realWorldApplications: [
      "Soil repose angle determination in civil geology.",
      "Dump truck bed tilt angle specification.",
      "Roof tile slip risk limits.",
    ],
    preview: {
      type: "inclined_plane",
      description: "Ramp angle breakaway threshold visualizer.",
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  }
];
