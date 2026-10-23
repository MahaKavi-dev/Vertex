import type { ExperimentDefinition } from '../experimentRegistry.types';

export const oscillations_wavesExperiments: readonly ExperimentDefinition[] = [
  {
    id: "spring_mass_oscillator",
    name: "Spring-Mass Oscillator",
    description: "Study periodic motion using a spring-mass system.",
    category: "oscillations_waves",
    categoryName: "Oscillations & Waves",
    order: 22,
    status: "connected",
    available: true,
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Simple Harmonic Motion (SHM) driven by Hooke's Law restoring force F = -k x. Natural oscillation period T = 2π √(m / k).",
    objectives: [
      "Measure oscillation period T as spring constant k and mass m change.",
      "Graph sinusoidal position x(t) and velocity v(t) phase shift.",
      "Verify total energy conservation between elastic PE and kinetic KE.",
    ],
    howItWorks:
      "A mass attached to a spring is displaced and released, generating sinusoidal harmonic oscillation telemetry.",
    keyVariables: [
      {
        name: "Mass",
        symbol: "m",
        description: "Oscillating mass",
        unit: "kg",
      },
      {
        name: "Spring Constant",
        symbol: "k",
        description: "Restoring spring stiffness",
        unit: "N/m",
      },
      {
        name: "Period",
        symbol: "T",
        description: "Time to complete 1 cycle",
        unit: "s",
      },
    ],
    realWorldApplications: [
      "Automotive suspension tuning.",
      "Seismic building tuned mass dampers.",
      "Clockwork harmonic resonators.",
    ],
    preview: {
      type: "pendulum",
      description: "Spring-mass sinusoidal oscillation visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Small-angle simple pendulum oscillation with period T ≈ 2π √(L / g), demonstrating period independence from bob mass and initial angle.",
    objectives: [
      "Verify pendulum period dependence on string length L.",
      "Confirm period independence from mass m for small angles (θ < 15°).",
      "Calculate gravitational constant g from measured period T and length L.",
    ],
    howItWorks:
      "A pendulum bob suspended by string length L swings under gravity, measuring oscillation timing.",
    keyVariables: [
      {
        name: "String Length",
        symbol: "L",
        description: "Distance from pivot to bob center",
        unit: "m",
      },
      {
        name: "Bob Mass",
        symbol: "m",
        description: "Mass of swinging weight",
        unit: "kg",
      },
      {
        name: "Period",
        symbol: "T",
        description: "Time for one full swing cycle",
        unit: "s",
      },
    ],
    realWorldApplications: [
      "Grandfather clocks and mechanical timekeeping.",
      "Gravitational acceleration field surveys.",
      "Wrecking ball swing mechanics.",
    ],
    preview: {
      type: "pendulum",
      description: "Simple pendulum 3D swing visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "advanced",
    estimatedTime: "20 mins",
    theory:
      "Oscillatory motion subject to viscous drag force F_d = -b v, leading to exponential amplitude decay over time: x(t) = A e^(-γt) cos(ω t).",
    objectives: [
      "Compare underdamped, critically damped, and overdamped regimes.",
      "Measure logarithmic decrement and damping factor b.",
      "Analyze energy dissipation rate due to friction/fluid resistance.",
    ],
    howItWorks:
      "An oscillating mass moves through a viscous fluid medium, recording decaying amplitude envelopes.",
    keyVariables: [
      {
        name: "Damping Factor",
        symbol: "b",
        description: "Viscous drag coefficient",
        unit: "N·s/m",
      },
      {
        name: "Mass",
        symbol: "m",
        description: "Oscillating mass",
        unit: "kg",
      },
      {
        name: "Spring Constant",
        symbol: "k",
        description: "Spring stiffness",
        unit: "N/m",
      },
    ],
    realWorldApplications: [
      "Vehicle shock absorber fluid damping.",
      "Door closer hydraulic dampers.",
      "Electrical RLC circuit damping.",
    ],
    preview: {
      type: "pendulum",
      description: "Exponential decay amplitude envelope visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Transverse and longitudinal wave propagation governed by wave equation v = f λ.",
    objectives: [
      "Relate wave speed v to frequency f and wavelength λ.",
      "Observe transverse displacement vs longitudinal compression waves.",
      "Demonstrate wave superposition and standing wave nodes.",
    ],
    howItWorks:
      "A continuous wave driver excites a string or medium, generating propagating displacement profiles.",
    keyVariables: [
      {
        name: "Wavelength",
        symbol: "λ",
        description: "Spatial distance between crests",
        unit: "m",
      },
      {
        name: "Frequency",
        symbol: "f",
        description: "Oscillations per second",
        unit: "Hz",
      },
      {
        name: "Wave Speed",
        symbol: "v",
        description: "Propagation velocity",
        unit: "m/s",
      },
    ],
    realWorldApplications: [
      "Acoustic sound wave propagation.",
      "Seismic P and S earth movement waves.",
      "Radio and optical wave transmission.",
    ],
    preview: {
      type: "generic",
      description: "Sinusoidal wave propagation visualizer.",
      enabled: true,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  }
];
