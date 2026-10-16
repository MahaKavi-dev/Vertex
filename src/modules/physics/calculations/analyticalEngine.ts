import type { ComparisonData, GenericMeasurementResult } from "../types/genericExperiment";
import { validateGenericExperimentConfig } from "../validation/genericValidator";

const requiredM3ExperimentIds = new Set([
  "horizontal_projectile",
  "angled_projectile",
  "vertical_throw",
  "elevated_projectile",
  "falling_object",
  "constant_force",
  "different_masses",
  "opposing_forces",
  "frictionless_incline",
  "incline_with_friction",
  "critical_angle",
]);

export interface AnalyticalMeasurement {
  id: string;
  label: string;
  value: number;
  unit: string;
}

export function calculateAnalyticalResults(
  experimentId: string,
  config: Record<string, unknown>,
): AnalyticalMeasurement[] {
  if (
    requiredM3ExperimentIds.has(experimentId)
    && !validateGenericExperimentConfig(experimentId, config).valid
  ) {
    return [];
  }

  const getNum = (key: string, fallback = 0): number => {
    const val = config[key];
    return typeof val === "number" && Number.isFinite(val) ? val : fallback;
  };

  switch (experimentId) {
    case "horizontal_projectile":
    case "angled_projectile":
    case "vertical_throw":
    case "elevated_projectile":
    case "projectile_motion": {
      const v0 = getNum("initialVelocity", 20);
      const angleDeg = getNum("launchAngle", 45);
      const g = getNum("gravity", 9.81);
      const h0 = getNum("initialHeight", 0);

      const rad = (angleDeg * Math.PI) / 180;
      const vx = v0 * Math.cos(rad);
      const vy = v0 * Math.sin(rad);

      const maxHeight = h0 + (vy * vy) / (2 * g);
      const flightTime = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
      const maxRange = vx * flightTime;
      const maxVelocity = Math.sqrt(v0 * v0 + 2 * g * h0);

      return [
        { id: "maximum_height", label: "Maximum Height", value: maxHeight, unit: "m" },
        { id: "maximum_range", label: "Maximum Range", value: maxRange, unit: "m" },
        { id: "flight_time", label: "Flight Time", value: flightTime, unit: "s" },
        { id: "maximum_velocity", label: "Maximum Velocity", value: maxVelocity, unit: "m/s" },
      ];
    }

    case "falling_object": {
      const h0 = getNum("initialHeight", 20);
      const v0 = getNum("initialVelocity", 0);
      const g = getNum("gravity", 9.81);

      const flightTime = (-v0 + Math.sqrt(v0 * v0 + 2 * g * h0)) / g;
      const impactVelocity = Math.sqrt(v0 * v0 + 2 * g * h0);
      const acceleration = g;

      return [
        { id: "flight_time", label: "Time of Fall", value: flightTime, unit: "s" },
        { id: "impact_velocity", label: "Impact Velocity", value: impactVelocity, unit: "m/s" },
        { id: "acceleration", label: "Acceleration", value: acceleration, unit: "m/s²" },
      ];
    }

    case "constant_force": {
      const m = getNum("mass", 10);
      const F = getNum("appliedForce", 50);
      const t = getNum("duration", 5);
      const mu = getNum("friction", 0);
      const g = 9.81;

      const frictionForce = mu * m * g;
      const netForce = Math.max(0, F - frictionForce);
      const acceleration = netForce / m;
      const finalVelocity = acceleration * t;
      const distance = 0.5 * acceleration * t * t;
      const workDone = netForce * distance;

      return [
        { id: "acceleration", label: "Acceleration", value: acceleration, unit: "m/s²" },
        { id: "final_velocity", label: "Final Velocity", value: finalVelocity, unit: "m/s" },
        { id: "distance_traveled", label: "Distance Traveled", value: distance, unit: "m" },
        { id: "work_done", label: "Work Done", value: workDone, unit: "J" },
      ];
    }

    case "different_masses": {
      const h0 = getNum("initialHeight", 20);
      const g = getNum("gravity", 9.81);

      const fallTime = Math.sqrt((2 * h0) / g);
      const impactSpeed = Math.sqrt(2 * g * h0);

      return [
        { id: "fall_time", label: "Common Fall Time", value: fallTime, unit: "s" },
        { id: "impact_speed", label: "Common Impact Speed", value: impactSpeed, unit: "m/s" },
        { id: "acceleration", label: "Gravitational Acceleration", value: g, unit: "m/s²" },
      ];
    }

    case "opposing_forces": {
      const m = getNum("mass", 5);
      const F1 = getNum("force1", 100);
      const F2 = getNum("force2", 40);
      const t = getNum("duration", 4);

      const netForce = F1 - F2;
      const acceleration = netForce / m;
      const finalVelocity = acceleration * t;
      const distance = 0.5 * acceleration * t * t;

      return [
        { id: "net_force", label: "Net Force", value: netForce, unit: "N" },
        { id: "acceleration", label: "Acceleration", value: acceleration, unit: "m/s²" },
        { id: "final_velocity", label: "Final Velocity", value: finalVelocity, unit: "m/s" },
        { id: "distance_traveled", label: "Distance Traveled", value: Math.abs(distance), unit: "m" },
      ];
    }

    case "frictionless_incline":
    case "incline_with_friction":
    case "inclined_plane": {
      const angleDeg = getNum("angle", 30);
      const L = getNum("length", 10);
      const mu = getNum("friction", 0);
      const g = getNum("gravity", 9.81);

      const rad = (angleDeg * Math.PI) / 180;
      const aNormal = g * Math.cos(rad);
      const aParallel = g * Math.sin(rad);
      const netAccel = Math.max(0, aParallel - mu * aNormal);

      const timeToBottom = netAccel > 0 ? Math.sqrt((2 * L) / netAccel) : 0;
      const finalVelocity = netAccel > 0 ? Math.sqrt(2 * netAccel * L) : 0;

      return [
        { id: "acceleration", label: "Acceleration", value: netAccel, unit: "m/s²" },
        { id: "final_velocity", label: "Final Velocity", value: finalVelocity, unit: "m/s" },
        { id: "time_to_bottom", label: "Time to Bottom", value: Number.isFinite(timeToBottom) ? timeToBottom : 0, unit: "s" },
        { id: "distance_traveled", label: "Distance Traveled", value: netAccel > 0 ? L : 0, unit: "m" },
      ];
    }

    case "critical_angle": {
      const muStatic = Math.max(0, getNum("staticFriction", 0.5));
      const criticalAngleRad = Math.atan(muStatic);
      const criticalAngleDeg = (criticalAngleRad * 180) / Math.PI;
      const measurements: AnalyticalMeasurement[] = [
        { id: "critical_angle", label: "Critical Incline Angle", value: criticalAngleDeg, unit: "°" },
        { id: "static_friction_coeff", label: "Static Friction (μs)", value: muStatic, unit: "" },
      ];
      if (typeof config.angle === "number" && Number.isFinite(config.angle)) {
        const angleDeg = config.angle;
        const isSliding = angleDeg >= criticalAngleDeg;
        measurements.push(
          { id: "current_angle", label: "Current Incline Angle", value: angleDeg, unit: "°" },
          { id: "sliding_state", label: "Sliding State", value: isSliding ? 1 : 0, unit: "(0=stuck, 1=sliding)" },
        );
      }
      return measurements;
    }

    case "work_done": {
      const F = getNum("force", 100);
      const d = getNum("distance", 10);
      const angleDeg = getNum("angle", 0);

      const rad = (angleDeg * Math.PI) / 180;
      const work = F * d * Math.cos(rad);

      return [
        { id: "work_done", label: "Work Done", value: work, unit: "J" },
        { id: "effective_force", label: "Parallel Force Component", value: F * Math.cos(rad), unit: "N" },
        { id: "displacement", label: "Displacement", value: d, unit: "m" },
      ];
    }

    case "potential_to_kinetic": {
      const m = getNum("mass", 3);
      const h = getNum("initialHeight", 15);
      const g = getNum("gravity", 9.81);

      const potentialEnergy = m * g * h;
      const finalSpeed = Math.sqrt(2 * g * h);
      const kineticEnergy = 0.5 * m * finalSpeed * finalSpeed;

      return [
        { id: "potential_energy", label: "Initial Potential Energy", value: potentialEnergy, unit: "J" },
        { id: "kinetic_energy", label: "Final Kinetic Energy", value: kineticEnergy, unit: "J" },
        { id: "final_velocity", label: "Final Velocity", value: finalSpeed, unit: "m/s" },
      ];
    }

    case "spring_potential": {
      const k = getNum("springConstant", 200);
      const x = getNum("displacement", 0.5);
      const m = getNum("mass", 2);

      const springEnergy = 0.5 * k * x * x;
      const maxVelocity = Math.sqrt((k * x * x) / m);

      return [
        { id: "spring_potential_energy", label: "Spring Potential Energy", value: springEnergy, unit: "J" },
        { id: "maximum_velocity", label: "Launch Velocity", value: maxVelocity, unit: "m/s" },
      ];
    }

    case "elastic_collision": {
      const m1 = getNum("mass1", 2);
      const v1i = getNum("velocity1", 10);
      const m2 = getNum("mass2", 4);
      const v2i = getNum("velocity2", 0);

      const v1f = ((m1 - m2) / (m1 + m2)) * v1i + ((2 * m2) / (m1 + m2)) * v2i;
      const v2f = ((2 * m1) / (m1 + m2)) * v1i + ((m2 - m1) / (m1 + m2)) * v2i;
      const totalMomentum = m1 * v1i + m2 * v2i;
      const totalKE = 0.5 * m1 * v1i * v1i + 0.5 * m2 * v2i * v2i;

      return [
        { id: "final_velocity_1", label: "Final Velocity 1", value: v1f, unit: "m/s" },
        { id: "final_velocity_2", label: "Final Velocity 2", value: v2f, unit: "m/s" },
        { id: "total_momentum", label: "Total Momentum", value: totalMomentum, unit: "kg·m/s" },
        { id: "total_kinetic_energy", label: "Total Kinetic Energy", value: totalKE, unit: "J" },
      ];
    }

    case "inelastic_collision": {
      const m1 = getNum("mass1", 3);
      const v1i = getNum("velocity1", 12);
      const m2 = getNum("mass2", 3);
      const v2i = getNum("velocity2", 0);
      const e = getNum("restitution", 0.0);

      const totalMass = m1 + m2;
      const vCom = (m1 * v1i + m2 * v2i) / totalMass;
      const v1f = vCom + ((m2 * (v1i - v2i)) / totalMass) * e;
      const v2f = vCom - ((m1 * (v1i - v2i)) / totalMass) * e;
      const initialKE = 0.5 * m1 * v1i * v1i + 0.5 * m2 * v2i * v2i;
      const finalKE = 0.5 * m1 * v1f * v1f + 0.5 * m2 * v2f * v2f;

      return [
        { id: "final_velocity_1", label: "Final Velocity 1", value: v1f, unit: "m/s" },
        { id: "final_velocity_2", label: "Final Velocity 2", value: v2f, unit: "m/s" },
        { id: "energy_lost", label: "Kinetic Energy Lost", value: initialKE - finalKE, unit: "J" },
      ];
    }

    case "ball_vs_wall": {
      const m = getNum("mass", 1.5);
      const vi = getNum("initialVelocity", 15);
      const e = getNum("restitution", 0.8);

      const vf = -e * vi;
      const impulse = m * (vf - vi);

      return [
        { id: "rebound_velocity", label: "Rebound Velocity", value: vf, unit: "m/s" },
        { id: "impulse", label: "Impulse on Ball", value: impulse, unit: "N·s" },
      ];
    }

    case "uniform_circular_motion": {
      const m = getNum("mass", 2);
      const r = getNum("radius", 5);
      const v = getNum("speed", 10);

      const ac = (v * v) / r;
      const Fc = (m * v * v) / r;
      const period = (2 * Math.PI * r) / v;
      const omega = v / r;

      return [
        { id: "centripetal_acceleration", label: "Centripetal Acceleration", value: ac, unit: "m/s²" },
        { id: "centripetal_force", label: "Centripetal Force", value: Fc, unit: "N" },
        { id: "period", label: "Orbital Period", value: period, unit: "s" },
        { id: "angular_velocity", label: "Angular Velocity", value: omega, unit: "rad/s" },
      ];
    }

    case "rotational_motion": {
      const I = getNum("inertia", 4);
      const tau = getNum("torque", 20);
      const t = getNum("duration", 5);

      const alpha = tau / I;
      const finalOmega = alpha * t;
      const angularDisp = 0.5 * alpha * t * t;

      return [
        { id: "angular_acceleration", label: "Angular Acceleration", value: alpha, unit: "rad/s²" },
        { id: "final_angular_velocity", label: "Final Angular Velocity", value: finalOmega, unit: "rad/s" },
        { id: "angular_displacement", label: "Angular Displacement", value: angularDisp, unit: "rad" },
      ];
    }

    case "torque_and_balance": {
      const m1 = getNum("mass1", 4);
      const d1 = getNum("distance1", 3);
      const m2 = getNum("mass2", 6);
      const d2 = getNum("distance2", 2);
      const g = 9.81;

      const torque1 = m1 * g * d1;
      const torque2 = m2 * g * d2;
      const netTorque = torque1 - torque2;

      return [
        { id: "torque_left", label: "Left Torque", value: torque1, unit: "N·m" },
        { id: "torque_right", label: "Right Torque", value: torque2, unit: "N·m" },
        { id: "net_torque", label: "Net Torque", value: netTorque, unit: "N·m" },
      ];
    }

    case "lever_experiment": {
      const effortArm = getNum("effortArm", 4);
      const loadArm = getNum("loadArm", 1);
      const loadForce = getNum("loadForce", 200);

      const mechanicalAdvantage = effortArm / loadArm;
      const requiredEffort = loadForce / mechanicalAdvantage;

      return [
        { id: "mechanical_advantage", label: "Mechanical Advantage", value: mechanicalAdvantage, unit: "" },
        { id: "effort_force", label: "Required Effort Force", value: requiredEffort, unit: "N" },
      ];
    }

    case "spring_mass_oscillator": {
      const m = getNum("mass", 2);
      const k = getNum("springConstant", 100);
      const A = getNum("amplitude", 0.5);

      const omega = Math.sqrt(k / m);
      const period = (2 * Math.PI) / omega;
      const frequency = 1 / period;
      const maxVelocity = A * omega;

      return [
        { id: "period", label: "Oscillation Period", value: period, unit: "s" },
        { id: "frequency", label: "Frequency", value: frequency, unit: "Hz" },
        { id: "angular_frequency", label: "Angular Frequency", value: omega, unit: "rad/s" },
        { id: "maximum_velocity", label: "Maximum Speed", value: maxVelocity, unit: "m/s" },
      ];
    }

    case "simple_pendulum": {
      const L = getNum("length", 2);
      const g = getNum("gravity", 9.81);

      const period = 2 * Math.PI * Math.sqrt(L / g);
      const frequency = 1 / period;

      return [
        { id: "period", label: "Pendulum Period", value: period, unit: "s" },
        { id: "frequency", label: "Frequency", value: frequency, unit: "Hz" },
      ];
    }

    case "damped_oscillation": {
      const m = getNum("mass", 1);
      const k = getNum("springConstant", 80);
      const b = getNum("dampingCoefficient", 1.5);

      const gamma = b / (2 * m);
      const omega0 = Math.sqrt(k / m);
      const isUnderdamped = omega0 > gamma;
      const omegad = isUnderdamped ? Math.sqrt(omega0 * omega0 - gamma * gamma) : 0;
      const period = omegad > 0 ? (2 * Math.PI) / omegad : 0;

      return [
        { id: "damping_ratio", label: "Damping Coefficient (γ)", value: gamma, unit: "1/s" },
        { id: "natural_frequency", label: "Natural Frequency (ω0)", value: omega0, unit: "rad/s" },
        { id: "damped_frequency", label: "Damped Frequency (ωd)", value: omegad, unit: "rad/s" },
        { id: "period", label: "Damped Period", value: period, unit: "s" },
      ];
    }

    case "wave_motion": {
      const f = getNum("frequency", 2);
      const lambda = getNum("wavelength", 4);
      const T = getNum("tension", 100);
      const mu = getNum("linearDensity", 0.05);

      const waveSpeed = Math.sqrt(T / mu);
      const calculatedWavelength = waveSpeed / f;

      return [
        { id: "wave_speed", label: "Wave Speed (v)", value: waveSpeed, unit: "m/s" },
        { id: "wavelength", label: "Wavelength (λ)", value: lambda || calculatedWavelength, unit: "m" },
        { id: "frequency", label: "Frequency (f)", value: f, unit: "Hz" },
      ];
    }

    default:
      return [];
  }
}

export function compareAnalyticalWithSimulation(
  analyticalResults: AnalyticalMeasurement[],
  simulationResults: GenericMeasurementResult[],
  tolerance = 0.05,
): ComparisonData {
  let passCount = 0;
  let failCount = 0;
  let totalDiff = 0;
  let maxDiff = 0;

  const measurements = analyticalResults.map((analytical) => {
    const sim = simulationResults.find((s) => s.id === analytical.id);
    const simulationValue = sim ? sim.value : 0;
    const absDiff = Math.abs(simulationValue - analytical.value);
    const relDiff = analytical.value !== 0 ? absDiff / Math.abs(analytical.value) : absDiff;

    const pass = relDiff <= tolerance;
    if (pass) passCount++;
    else failCount++;

    totalDiff += relDiff;
    if (relDiff > maxDiff) maxDiff = relDiff;

    return {
      id: analytical.id,
      analyticalValue: analytical.value,
      simulationValue,
      absoluteDifference: absDiff,
      relativeDifference: relDiff,
      pass,
    };
  });

  const count = measurements.length;
  const avgDiff = count > 0 ? totalDiff / count : 0;
  const overallPass = failCount === 0;

  return {
    model: "analytical_physics_reference",
    tolerance,
    measurements,
    overallPass,
    summaryStats: {
      averageDifference: avgDiff,
      maxDifference: maxDiff,
      passCount,
      failCount,
    },
  };
}
