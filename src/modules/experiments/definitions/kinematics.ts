import type { ExperimentDefinition } from '../experimentRegistry.types';

export const kinematicsExperiments: readonly ExperimentDefinition[] = [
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
  }
];
