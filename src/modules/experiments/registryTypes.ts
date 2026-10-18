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

