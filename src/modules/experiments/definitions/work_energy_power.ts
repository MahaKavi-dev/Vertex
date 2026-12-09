import type { ExperimentDefinition } from '../experimentRegistry.types';

export const work_energy_powerExperiments: readonly ExperimentDefinition[] = [
  {
    id: "work_done",
    name: "Work Done",
    description: "Investigate the relationship between force, displacement, and work.",
    category: "work_energy_power",
    categoryName: "Work, Energy & Power",
    order: 12,
    status: "connected",
    available: true,
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Work defined as dot product of force vector and displacement vector: W = F · d cos(ϕ).",
    objectives: [
      "Calculate mechanical work for parallel, perpendicular, and angled forces.",
      "Understand why perpendicular forces perform zero mechanical work.",
      "Graph force vs displacement curve to find total work done.",
    ],
    howItWorks:
      "A pulling force acts on an object at angle ϕ over distance d, tracking work input in Joules.",
    keyVariables: [
      {
        name: "Force Magnitude",
        symbol: "F",
        description: "Applied force vector magnitude",
        unit: "N",
      },
      {
        name: "Displacement",
        symbol: "d",
        description: "Distance object travels",
        unit: "m",
      },
      {
        name: "Force Angle",
        symbol: "ϕ",
        description: "Angle between force and motion vector",
        unit: "°",
      },
    ],
    realWorldApplications: [
      "Crane hoisting and cargo transport energy.",
      "Manual sled hauling efficiency.",
      "Ergonomic tool pulling design.",
    ],
    preview: {
      type: "generic",
      description: "Work calculation force vector visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "15 mins",
    theory:
      "Conservation of mechanical energy E_total = PE + KE. Gravitational potential energy (m g h) converts completely into kinetic energy (1/2 m v²).",
    objectives: [
      "Verify mechanical energy conservation in frictionless descent.",
      "Graph real-time interchange between PE and KE curves.",
      "Calculate final velocity v = √(2 g h) independently of path.",
    ],
    howItWorks:
      "An object descends a frictionless curved track. Total energy remains constant as potential energy decreases and kinetic energy rises.",
    keyVariables: [
      {
        name: "Initial Height",
        symbol: "h",
        description: "Starting elevation",
        unit: "m",
      },
      {
        name: "Object Mass",
        symbol: "m",
        description: "Mass of moving body",
        unit: "kg",
      },
      {
        name: "Velocity",
        symbol: "v",
        description: "Instantaneous speed",
        unit: "m/s",
      },
    ],
    realWorldApplications: [
      "Hydroelectric power generation reservoirs.",
      "Roller coaster speed and loop entry design.",
      "Pendulum energy interchange.",
    ],
    preview: {
      type: "generic",
      description: "Energy bar chart live transformation visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "15 mins",
    theory:
      "Hooke's Law (F = -k x) and elastic potential energy E_p = 1/2 k x² stored in stretched or compressed springs.",
    objectives: [
      "Measure elastic potential energy stored in compressed springs.",
      "Verify linear spring force vs displacement relationship.",
      "Calculate launch velocity when spring energy transfers to mass.",
    ],
    howItWorks:
      "Compress a spring by distance x, release it, and measure how elastic potential converts into mass kinetic energy.",
    keyVariables: [
      {
        name: "Spring Constant",
        symbol: "k",
        description: "Stiffness rating of spring",
        unit: "N/m",
      },
      {
        name: "Compression",
        symbol: "x",
        description: "Displacement from equilibrium",
        unit: "m",
      },
    ],
    realWorldApplications: [
      "Vehicle suspension shock absorbers.",
      "Pinball launcher mechanisms.",
      "Trampoline elastic bounce design.",
    ],
    preview: {
      type: "generic",
      description: "Spring compression energy visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  }
];
