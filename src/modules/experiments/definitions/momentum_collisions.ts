import type { ExperimentDefinition } from '../experimentRegistry.types';

export const momentum_collisionsExperiments: readonly ExperimentDefinition[] = [
  {
    id: "elastic_collision",
    name: "Elastic Collision",
    description: "Explore conservation of momentum and kinetic energy.",
    category: "momentum_collisions",
    categoryName: "Momentum & Collisions",
    order: 15,
    status: "connected",
    available: true,
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Conservation of momentum (m₁ v₁ + m₂ v₂ = m₁ v₁' + m₂ v₂') and conservation of kinetic energy in ideal 1D elastic impacts.",
    objectives: [
      "Verify momentum conservation before and after collision.",
      "Demonstrate total kinetic energy retention in elastic collisions.",
      "Explore velocity exchange when colliding identical masses (m₁ = m₂).",
    ],
    howItWorks:
      "Two gliders on an air track collide. Telemetry records velocities and energies before and after impact.",
    keyVariables: [
      {
        name: "Mass 1",
        symbol: "m₁",
        description: "Mass of primary body",
        unit: "kg",
      },
      {
        name: "Velocity 1",
        symbol: "v₁",
        description: "Initial speed of body 1",
        unit: "m/s",
      },
      {
        name: "Mass 2",
        symbol: "m₂",
        description: "Mass of secondary body",
        unit: "kg",
      },
      {
        name: "Velocity 2",
        symbol: "v₂",
        description: "Initial speed of body 2",
        unit: "m/s",
      },
    ],
    realWorldApplications: [
      "Billiard ball collisions.",
      "Subatomic particle scattering experiments.",
      "Newton's cradle balance.",
    ],
    preview: {
      type: "generic",
      description: "Elastic glider collision track visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "15 mins",
    theory:
      "Momentum conservation in collisions where kinetic energy is dissipated into thermal energy or structural deformation (e.g. perfectly inelastic collisions where bodies stick together).",
    objectives: [
      "Verify momentum conservation despite kinetic energy loss.",
      "Calculate energy lost to thermal/deformation mechanisms.",
      "Determine combined velocity v' = (m₁ v₁ + m₂ v₂) / (m₁ + m₂).",
    ],
    howItWorks:
      "Two colliding blocks latch together upon impact, measuring combined speed and calculating thermal energy dissipation.",
    keyVariables: [
      {
        name: "Mass 1",
        symbol: "m₁",
        description: "Mass of body 1",
        unit: "kg",
      },
      {
        name: "Mass 2",
        symbol: "m₂",
        description: "Mass of body 2",
        unit: "kg",
      },
      {
        name: "Kinetic Energy Loss",
        symbol: "ΔKE",
        description: "Energy dissipated upon impact",
        unit: "J",
      },
    ],
    realWorldApplications: [
      "Automotive crumple zone crash testing.",
      "Coupling railway freight cars.",
      "Ballistic pendulum projectile capture.",
    ],
    preview: {
      type: "generic",
      description: "Inelastic latching collision visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Impulse-momentum theorem (J = ∫ F dt = Δp) and coefficient of restitution (e) during collision with an infinitely massive rigid boundary.",
    objectives: [
      "Calculate impulse vector imparted by wall on bouncing object.",
      "Measure coefficient of restitution e = v_rebound / v_impact.",
      "Analyze impact contact duration vs peak force spike.",
    ],
    howItWorks:
      "A ball strikes a stationary rigid wall at speed v. Telemetry tracks force pulse duration and rebound velocity.",
    keyVariables: [
      {
        name: "Impact Velocity",
        symbol: "v_in",
        description: "Speed prior to impact",
        unit: "m/s",
      },
      {
        name: "Restitution Coeff.",
        symbol: "e",
        description: "Bounciness factor",
        unit: "-",
      },
      {
        name: "Impulse",
        symbol: "J",
        description: "Change in momentum",
        unit: "N·s",
      },
    ],
    realWorldApplications: [
      "Tennis, squash, and basketball rebound tuning.",
      "Vehicle impact barrier testing.",
      "Vibration damping bumpers.",
    ],
    preview: {
      type: "generic",
      description: "Wall bounce impulse spike visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  }
];
