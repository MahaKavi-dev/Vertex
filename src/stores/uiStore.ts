import { create } from "zustand";
import type { ProjectileMotionConfig } from "../modules/physics/types/experiment";

type Theme = "dark" | "light";

interface UIState {
  selectedObject: string | null;
  activeTool: string;
  activePanel: string | null;

  theme: Theme;

  editMode: "edit" | "simulation";

  simulationRunning: boolean;
  simulationCompleted: boolean;
  simulationTime: number;

  resetKey: number;
  replayKey: number;

  projectileConfig: ProjectileMotionConfig;

  experimentName: string;
  experimentDescription: string;

  setSelectedObject: (id: string | null) => void;
  setActiveTool: (tool: string) => void;
  setActivePanel: (panel: string | null) => void;

  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  setEditMode: (mode: "edit" | "simulation") => void;

  startSimulation: () => void;
  pauseSimulation: () => void;
  completeSimulation: () => void;
  resetSimulation: () => void;
  setSimulationTime: (time: number) => void;

  setProjectileConfig: (config: ProjectileMotionConfig) => void;

  setExperimentName: (name: string) => void;
  setExperimentDescription: (description: string) => void;
}

const getInitialTheme = (): Theme => {
  if (typeof window === "undefined") {
    return "dark";
  }

  return localStorage.getItem("vertex-theme") === "light"
    ? "light"
    : "dark";
};

export const useUIStore = create<UIState>((set) => ({
  selectedObject: null,
  activeTool: "select",
  activePanel: null,

  theme: getInitialTheme(),

  editMode: "edit",

  simulationRunning: false,
  simulationCompleted: false,
  simulationTime: 0,

  resetKey: 0,
  replayKey: 0,

  projectileConfig: {
    mass: 2,
    initialVelocity: 20,
    launchAngle: 45,
    gravity: 9.81,
    initialHeight: 0,
    airResistance: 0,
  },

  experimentName: "Projectile Motion Experiment",
  experimentDescription: "",

  setSelectedObject: (id) =>
    set({
      selectedObject: id,
    }),

  setActiveTool: (tool) =>
    set({
      activeTool: tool,
    }),

  setActivePanel: (panel) =>
    set({
      activePanel: panel,
    }),

  setTheme: (theme) => {
    localStorage.setItem("vertex-theme", theme);

    set({
      theme,
    });
  },

  toggleTheme: () =>
    set((state) => {
      const nextTheme =
        state.theme === "dark"
          ? "light"
          : "dark";

      localStorage.setItem(
        "vertex-theme",
        nextTheme
      );

      return {
        theme: nextTheme,
      };
    }),

  setEditMode: (mode) =>
    set({
      editMode: mode,
    }),

  startSimulation: () =>
    set((state) => {
      if (state.simulationCompleted) {
        return {
          editMode: "simulation",
          simulationRunning: true,
          simulationCompleted: false,
          replayKey: state.replayKey + 1,
        };
      }

      return {
        editMode: "simulation",
        simulationRunning: true,
      };
    }),

  pauseSimulation: () =>
    set({
      simulationRunning: false,
    }),

  completeSimulation: () =>
    set({
      simulationRunning: false,
      simulationCompleted: true,
    }),

  resetSimulation: () =>
    set((state) => ({
      editMode: "edit",
      simulationRunning: false,
      simulationCompleted: false,
      simulationTime: 0,
      resetKey: state.resetKey + 1,
    })),

  setSimulationTime: (time) =>
    set({
      simulationTime: time,
    }),

  setProjectileConfig: (config) =>
    set((state) => ({
      projectileConfig: config,
      simulationRunning: false,
      simulationCompleted: false,
      replayKey: state.replayKey + 1,
    })),

  setExperimentName: (name) =>
    set({
      experimentName: name,
    }),

  setExperimentDescription: (description) =>
    set({
      experimentDescription: description,
    }),
}));