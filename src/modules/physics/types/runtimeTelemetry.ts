import type { Vector3 } from "../../../physics/types";

export interface M3TimestampedObjectState {
  objectId: string;
  time: number;
  position: Vector3;
  velocity: Vector3;
  acceleration?: Vector3;
}
export interface M3MassState extends M3TimestampedObjectState { mass: number; }
export interface M3LandingEvent {
  type: "landing";
  time: number;
  objectId: string;
  preImpact: M3MassState;
}
export interface M3CollisionState {
  objectId: string;
  time: number;
  position: Vector3;
  velocity: Vector3;
  mass: number;
}
export interface M3CollisionEvent {
  type: "collision";
  time: number;
  preImpact: M3CollisionState[];
  postImpact: M3CollisionState[];
}
export interface M3InclineMeasurement { objectId: string; distanceAlongSlope: number; time: number; }
export interface M3EnergyState { objectId: string; time: number; mass: number; height: number; speed: number; }
export interface M3EnergyMilestone { name: "start" | "halfway" | "end"; state: M3EnergyState; }
export interface M3ExperimentCompletion { completed: boolean; time: number; finalStates: M3TimestampedObjectState[]; reason: string; }
export interface M3NumericalSample extends M3TimestampedObjectState { angle?: number; angularVelocity?: number; }
