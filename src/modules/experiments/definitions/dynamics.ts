import type { ExperimentDefinition } from '../experimentRegistry.types';

export const dynamicsExperiments: readonly ExperimentDefinition[] = [
  {
    id: "falling_object",
    name: "Falling Object",
    description: "Study the motion of an object under gravitational acceleration.",
    category: "dynamics",
    categoryName: "Newtonian Dynamics",
    order: 5,
    status: "connected",
    available: true,
    difficulty: "beginner",
    estimatedTime: "10 mins",
    theory:
      "Free fall acceleration under gravity. In the absence of air drag, all objects experience identical gravitational acceleration g regardless of mass.",
    objectives: [
      "Verify Galileo's principle of mass-independent free fall acceleration.",
      "Measure displacement proportional to the square of time (y = 1/2 g t²).",
      "Observe air resistance impact on terminal velocity.",
    ],
    howItWorks:
      "Objects are released from rest at height y₀. Free-fall acceleration and velocity graphs are recorded until ground contact.",
    keyVariables: [
      {
        name: "Release Height",
        symbol: "h",
        description: "Distance above ground at release",
        unit: "m",
      },
      {
        name: "Object Mass",
        symbol: "m",
        description: "Mass of the falling body",
        unit: "kg",
      },
      {
        name: "Air Drag Coeff.",
        symbol: "c_d",
        description: "Atmospheric drag coefficient",
        unit: "N·s/m",
      },
    ],
    realWorldApplications: [
      "Skydiving terminal velocity calculations.",
      "Drop-tower testing for g-force resilience.",
      "Safety engineering for falling debris hazards.",
    ],
    preview: {
      type: "falling_object",
      description: "Dual-mass free fall comparison visualization.",
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Newton's Second Law of Motion (F = m a). A constant net force applied to a body produces constant linear acceleration.",
    objectives: [
      "Demonstrate linear relationship between net applied force and acceleration.",
      "Calculate object velocity and displacement over time under constant force.",
      "Verify momentum rate of change dP/dt equals net applied force.",
    ],
    howItWorks:
      "A steady horizontal force F is applied to a mass m resting on a frictionless track, measuring acceleration directly.",
    keyVariables: [
      {
        name: "Applied Force",
        symbol: "F",
        description: "Net constant force applied",
        unit: "N",
      },
      {
        name: "Object Mass",
        symbol: "m",
        description: "Inertial mass of object",
        unit: "kg",
      },
      {
        name: "Acceleration",
        symbol: "a",
        description: "Resulting rate of velocity change",
        unit: "m/s²",
      },
    ],
    realWorldApplications: [
      "Spacecraft thruster acceleration in vacuum.",
      "Linear motor train propulsion.",
      "Pneumatic piston actuators.",
    ],
    preview: {
      type: "generic",
      description: "Constant force acceleration trolley visualizer.",
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Inertia and Newton's Second Law. Acceleration is inversely proportional to mass for a fixed applied force (a = F / m).",
    objectives: [
      "Compare acceleration curves of light vs heavy masses under identical force.",
      "Understand inertia as resistance to changes in motion.",
      "Graph inverse relationship between mass and acceleration.",
    ],
    howItWorks:
      "Identical forces act on two blocks of differing mass simultaneously, recording displacement and velocity side-by-side.",
    keyVariables: [
      {
        name: "Primary Mass",
        symbol: "m₁",
        description: "Mass of first body",
        unit: "kg",
      },
      {
        name: "Secondary Mass",
        symbol: "m₂",
        description: "Mass of second body",
        unit: "kg",
      },
      {
        name: "Applied Force",
        symbol: "F",
        description: "Equal force applied to both bodies",
        unit: "N",
      },
    ],
    realWorldApplications: [
      "Vehicle payload acceleration benchmarks.",
      "Cargo crane hoist sizing.",
      "Rocket payload-to-fuel ratio optimization.",
    ],
    preview: {
      type: "generic",
      description: "Side-by-side mass acceleration visualizer.",
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "15 mins",
    theory:
      "Vector summation of forces and static/dynamic equilibrium. The net force is the vector sum of all opposing external forces.",
    objectives: [
      "Calculate net force from multiple opposing force vectors.",
      "Identify static equilibrium conditions where net force F_net = 0.",
      "Determine direction of acceleration based on force imbalance.",
    ],
    howItWorks:
      "Opposing force vectors pull a central mass block in opposite directions, displaying net force magnitude and acceleration direction.",
    keyVariables: [
      {
        name: "Forward Force",
        symbol: "F₁",
        description: "Positive direction force component",
        unit: "N",
      },
      {
        name: "Opposing Force",
        symbol: "F₂",
        description: "Negative direction force component",
        unit: "N",
      },
      {
        name: "Net Force",
        symbol: "F_net",
        description: "Vector sum of forces",
        unit: "N",
      },
    ],
    realWorldApplications: [
      "Tug-of-war structural tension analysis.",
      "Aircraft thrust vs aerodynamic drag equilibrium.",
      "Braking force vs engine torque in automobiles.",
    ],
    preview: {
      type: "generic",
      description: "Opposing force vector balance visualizer.",
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  }
];
