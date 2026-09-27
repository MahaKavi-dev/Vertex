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

export type ExperimentDifficulty =
  | "beginner"
  | "intermediate"
  | "advanced";

export interface KeyVariable {
  name: string;
  symbol?: string;
  description: string;
  unit?: string;
}

export interface ExperimentVideoCallout {
  timestamp: string;
  label: string;
  description: string;
}

export interface ExperimentVideo {
  provider: "custom" | "youtube" | "html5";
  source: string;
  poster?: string;
  title: string;
  duration: string;
  callouts?: ExperimentVideoCallout[];
}

export interface ExperimentPreview {
  type: "projectile" | "falling_object" | "inclined_plane" | "pendulum" | "generic";
  description: string;
  enabled: boolean;
}

export interface ExperimentSimulator {
  type: "projectile_motion" | "inclined_plane" | "generic_physics" | "coming_soon";
  available: boolean;
}

export interface ExperimentDefinition {
  id: ExperimentType | string;
  name: string;
  description: string;
  category: ExperimentCategory;
  categoryName: string;
  order: number;
  status: ExperimentStatus;
  available?: boolean;
  difficulty: ExperimentDifficulty;
  estimatedTime: string;
  theory: string;
  objectives: string[];
  howItWorks: string;
  keyVariables: KeyVariable[];
  realWorldApplications: string[];
  preview: ExperimentPreview;
  video?: ExperimentVideo;
  simulator: ExperimentSimulator;
}

export const EXPERIMENT_REGISTRY: readonly ExperimentDefinition[] = [
  // ─────────────────────────────────────────
  // 1. KINEMATICS & PROJECTILE MOTION
  // ─────────────────────────────────────────
  {
    id: "horizontal_projectile",
    name: "Horizontal Projectile",
    description: "Study projectile motion with horizontal initial velocity under gravity.",
    category: "kinematics",
    categoryName: "Kinematics & Projectile Motion",
    order: 1,
    status: "connected",
    available: true,
    difficulty: "beginner",
    estimatedTime: "15 mins",
    theory:
      "Horizontal projectile motion describes the trajectory of an object launched horizontally from an elevation with zero initial vertical velocity. The motion is a combination of constant horizontal velocity (vₓ = v₀) and uniformly accelerated vertical motion (vᵧ = -gt) under gravity.",
    objectives: [
      "Analyze horizontal displacement (range) as a function of initial speed and launch elevation height.",
      "Verify the independence of perpendicular horizontal and vertical velocity components.",
      "Observe the parabolic trajectory path under uniform downward gravitational acceleration.",
    ],
    howItWorks:
      "An object is launched horizontally at initial velocity v₀ from height y₀. High-speed 3D simulation telemetry tracks positions and velocity vectors in real-time until impact.",
    keyVariables: [
      {
        name: "Initial Velocity",
        symbol: "v₀",
        description: "Starting horizontal launch speed",
        unit: "m/s",
      },
      {
        name: "Launch Angle",
        symbol: "θ",
        description: "Angle above horizontal plane (fixed at 0° for horizontal launch)",
        unit: "°",
      },
      {
        name: "Gravity",
        symbol: "g",
        description: "Gravitational acceleration constant",
        unit: "m/s²",
      },
      {
        name: "Initial Height",
        symbol: "y₀",
        description: "Elevation height above ground",
        unit: "m",
      },
      {
        name: "Mass",
        symbol: "m",
        description: "Mass of the projectile sphere",
        unit: "kg",
      },
      {
        name: "Air Resistance",
        symbol: "k",
        description: "Drag coefficient (set to 0 for ideal vacuum)",
        unit: "N·s/m",
      },
    ],
    realWorldApplications: [
      "Calculating landing zones for cargo packages dropped from aircraft.",
      "Designing water discharge streams from dam spillways and firehoses.",
      "Mapping ballistic trajectories in civil engineering and sports physics.",
    ],
    preview: {
      type: "projectile",
      description: "Interactive 3D projectile trajectory visualizer with vector overlays.",
      enabled: true,
    },
    video: {
      provider: "custom",
      source: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      poster: "placeholder:horizontal_projectile",
      title: "Horizontal Projectile Kinematics & Trajectories",
      duration: "2:15",
      callouts: [
        {
          timestamp: "0:15",
          label: "Independent Velocity Vectors",
          description: "Horizontal velocity stays constant while vertical velocity accelerates downward under gravity.",
        },
        {
          timestamp: "0:45",
          label: "Parabolic Flight Path",
          description: "Combining constant v_x and accelerated v_y produces a quadratic curve trajectory.",
        },
        {
          timestamp: "1:30",
          label: "Impact Range Formula",
          description: "Total horizontal range equals v_0 multiplied by the square root of (2h / g).",
        },
      ],
    },
    simulator: {
      type: "projectile_motion",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "15 mins",
    theory:
      "Angled projectile motion considers an object launched at an arbitrary angle θ above the horizontal plane. The initial velocity components are vₓ = v₀ cos(θ) and vᵧ = v₀ sin(θ).",
    objectives: [
      "Determine the optimal launch angle for maximum horizontal range.",
      "Examine peak apex height and total flight duration across different launch angles.",
      "Compare symmetrical ascent and descent velocity profiles under ideal conditions.",
    ],
    howItWorks:
      "A projectile is launched from ground level at angle θ. The launch vector is decomposed into orthogonal components to model apex elevation and flight range.",
    keyVariables: [
      {
        name: "Initial Velocity",
        symbol: "v₀",
        description: "Magnitude of initial velocity vector",
        unit: "m/s",
      },
      {
        name: "Launch Angle",
        symbol: "θ",
        description: "Angle of launch above ground",
        unit: "°",
      },
      {
        name: "Gravity",
        symbol: "g",
        description: "Acceleration due to gravity",
        unit: "m/s²",
      },
    ],
    realWorldApplications: [
      "Field athletics (shot put, javelin, long jump).",
      "Artillery trajectory aiming and ballistics.",
      "Spacecraft launch trajectory planning.",
    ],
    preview: {
      type: "projectile",
      description: "Arc trajectory visualization at variable launch angles.",
      enabled: false,
    },
    simulator: {
      type: "projectile_motion",
      available: true,
    },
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
    difficulty: "beginner",
    estimatedTime: "10 mins",
    theory:
      "1D vertical free fall and upward launch under gravity, demonstrating constant downward acceleration -g and velocity sign reversal at peak apex height.",
    objectives: [
      "Measure peak altitude for a given vertical initial speed.",
      "Verify time symmetry of upward flight and downward return.",
      "Analyze instantaneous velocity at peak apex height (v = 0 m/s).",
    ],
    howItWorks:
      "An object is projected straight upwards. Gravitational deceleration slows it to zero velocity at peak height before accelerating it back downward.",
    keyVariables: [
      {
        name: "Initial Velocity",
        symbol: "v₀y",
        description: "Upward vertical initial speed",
        unit: "m/s",
      },
      {
        name: "Gravity",
        symbol: "g",
        description: "Downward gravitational constant",
        unit: "m/s²",
      },
    ],
    realWorldApplications: [
      "Rocket launch staging and vertical recovery.",
      "Bounce height analysis in athletic sports.",
      "Sensor drop calibration towers.",
    ],
    preview: {
      type: "falling_object",
      description: "1D vertical trajectory motion visualization.",
      enabled: false,
    },
    simulator: {
      type: "projectile_motion",
      available: true,
    },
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
    difficulty: "intermediate",
    estimatedTime: "20 mins",
    theory:
      "Combines initial elevation height y₀ with non-zero launch angle θ. Asymmetry between launch height and landing height shifts the optimal range angle below 45°.",
    objectives: [
      "Investigate why optimal launch angle decreases below 45° for elevated launches.",
      "Calculate total flight duration considering non-zero initial potential energy.",
      "Compare flat-ground vs elevated landing point trajectories.",
    ],
    howItWorks:
      "The launcher is placed at height y₀ above ground level. The projectile follows an asymmetric parabolic trajectory to ground impact.",
    keyVariables: [
      {
        name: "Initial Elevation",
        symbol: "y₀",
        description: "Starting height of launch point",
        unit: "m",
      },
      {
        name: "Launch Speed",
        symbol: "v₀",
        description: "Magnitude of launch velocity",
        unit: "m/s",
      },
      {
        name: "Launch Angle",
        symbol: "θ",
        description: "Elevation angle above horizon",
        unit: "°",
      },
    ],
    realWorldApplications: [
      "Ski jumping and cliff diving dynamics.",
      "Roof runoff and emergency chute deployment.",
      "Cliffside coastal artillery trajectories.",
    ],
    preview: {
      type: "projectile",
      description: "Elevated platform projectile simulation preview.",
      enabled: false,
    },
    simulator: {
      type: "projectile_motion",
      available: true,
    },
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
      enabled: false,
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
      enabled: false,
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
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
      enabled: false,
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
      enabled: false,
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
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
      enabled: false,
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
      enabled: false,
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
      enabled: false,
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
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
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
      enabled: false,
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
      enabled: false,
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
      enabled: false,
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
      enabled: false,
    },
    simulator: {
      type: "generic_physics",
      available: true,
    },
  },
];

export function getExperimentDefinition(
  id: string,
): ExperimentDefinition | undefined {
  return EXPERIMENT_REGISTRY.find(
    (experiment) =>
      experiment.id === id ||
      (id === "projectile_motion" && experiment.id === "horizontal_projectile")
  );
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