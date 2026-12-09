import { create } from "zustand";
import type { ExperimentType } from "../modules/physics/types/genericExperiment";
import type {
  SimulationMeasurement,
  SimulationSnapshot,
} from "../modules/physics/types/timeSeries";
import type { SavedExperiment } from "../lib/experiments";
import type { SavedRun } from "../lib/runs";
import {
  getDefaultConfigForExperiment,
  getSchemaForExperiment,
  hasExperimentConfigSchema,
} from "../modules/experiments/experimentConfigSchemas";

type Theme = "dark" | "light";

interface UIState {
  selectedObject: string | null;
  activeTool: string;
  activePanel: string | null;

  theme: Theme;

  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;

  editMode: "edit" | "simulation";

  simulationRunning: boolean;
  simulationCompleted: boolean;
  configurationDirty: boolean;
  simulationTime: number;

  simulationError: string | null;
  simulationInitializing: boolean;

  simulationSnapshots: SimulationSnapshot[];
  simulationMeasurements: SimulationMeasurement[];

  savedExperiments: SavedExperiment[];
  savedRuns: SavedRun[];
  experimentHistoryLoading: boolean;
  selectedSavedExperimentId: string | null;

  aiExplanation: string | null;
  aiLoading: boolean;
  aiError: string | null;

  resetKey: number;
  replayKey: number;
  cameraResetKey: number;

  selectedExperiment: ExperimentType;

  genericConfig: Record<string, unknown>;

  experimentName: string;
  experimentDescription: string;

  setSelectedObject: (id: string | null) => void;
  setActiveTool: (tool: string) => void;
  setActivePanel: (panel: string | null) => void;

  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;

  setEditMode: (mode: "edit" | "simulation") => void;

  startSimulation: () => void;
  pauseSimulation: () => void;
  completeSimulation: () => void;
  resetSimulation: () => void;

  setSimulationError: (error: string | null) => void;
  setSimulationInitializing: (initializing: boolean) => void;

  setSimulationTime: (time: number) => void;

  setSimulationSnapshots: (
    snapshots: SimulationSnapshot[]
  ) => void;

  setSimulationMeasurements: (
    measurements: SimulationMeasurement[]
  ) => void;

  setSavedExperiments: (experiments: SavedExperiment[]) => void;
  setSavedRuns: (runs: SavedRun[]) => void;
  setExperimentHistoryLoading: (loading: boolean) => void;
  setSelectedSavedExperimentId: (id: string | null) => void;

  setAIExplanation: (explanation: string | null) => void;
  setAILoading: (loading: boolean) => void;
  setAIError: (error: string | null) => void;
  clearAIState: () => void;
  resetCameraView: () => void;

  setSelectedExperiment: (experiment: ExperimentType) => void;

  setGenericConfig: (
    config: Record<string, unknown>
  ) => void;

  loadExperimentConfig: (experiment: {
    name: string;
    description?: string | null;
    experimentType?: string;
    configuration: Record<string, unknown>;
  }) => void;

  setExperimentName: (name: string) => void;
  setExperimentDescription: (description: string) => void;
}

const getInitialTheme = (): Theme => {
  if (typeof window === "undefined") {
    return "light";
  }

  const storedTheme = localStorage.getItem("vertex-theme");
  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }

  return "light";
};

export function normalizeExperimentConfig(
  experimentId: string,
  configuration: Record<string, unknown>,
): Record<string, number | boolean> {
  const defaults = getDefaultConfigForExperiment(experimentId);
  const fields = getSchemaForExperiment(experimentId).fields;

  for (const field of fields) {
    const value = configuration[field.name];
    if (field.locked) continue;
    if (field.type === "number" && typeof value === "number" && Number.isFinite(value)) {
      defaults[field.name] = value;
    } else if (field.type === "boolean" && typeof value === "boolean") {
      defaults[field.name] = value;
    }
  }

  return defaults;
}

export const useUIStore = create<UIState>((set) => ({
  selectedObject: null,
  activeTool: "select",
  activePanel: null,

  theme: getInitialTheme(),

  sidebarCollapsed: false,
  mobileMenuOpen: false,

  editMode: "edit",

  simulationRunning: false,
  simulationCompleted: false,
  configurationDirty: false,
  simulationTime: 0,

  simulationError: null,
  simulationInitializing: false,

  simulationSnapshots: [],
  simulationMeasurements: [],

  savedExperiments: [],
  savedRuns: [],
  experimentHistoryLoading: false,
  selectedSavedExperimentId: null,

  aiExplanation: null,
  aiLoading: false,
  aiError: null,

  resetKey: 0,
  replayKey: 0,
  cameraResetKey: 0,

  selectedExperiment: "projectile_motion",

  genericConfig: getDefaultConfigForExperiment("projectile_motion"),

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

  toggleSidebarCollapsed: () =>
    set((state) => ({
      sidebarCollapsed: !state.sidebarCollapsed,
    })),

  setSidebarCollapsed: (collapsed) =>
    set({
      sidebarCollapsed: collapsed,
    }),

  setMobileMenuOpen: (open) =>
    set({
      mobileMenuOpen: open,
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
          configurationDirty: false,
          simulationTime: 0,
          simulationSnapshots: [],
          simulationMeasurements: [],
          simulationError: null,
          simulationInitializing: false,
          aiExplanation: null,
          aiLoading: false,
          aiError: null,
          replayKey: state.replayKey + 1,
        };
      }

      if (state.simulationTime === 0) {
        return {
          editMode: "simulation",
          simulationRunning: true,
          simulationCompleted: false,
          configurationDirty: false,
          simulationTime: 0,
          simulationSnapshots: [],
          simulationMeasurements: [],
          simulationError: null,
          simulationInitializing: false,
          aiExplanation: null,
          aiLoading: false,
          aiError: null,
        };
      }

      return {
        editMode: "simulation",
        simulationRunning: true,
        simulationError: null,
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
      configurationDirty: false,
      simulationTime: 0,
      simulationSnapshots: [],
      simulationMeasurements: [],
      simulationError: null,
      simulationInitializing: false,
      aiExplanation: null,
      aiLoading: false,
      aiError: null,
      resetKey: state.resetKey + 1,
    })),

  setSimulationError: (error) =>
    set({
      simulationError: error,
    }),

  setSimulationInitializing: (initializing) =>
    set({
      simulationInitializing: initializing,
    }),

  setSimulationTime: (time) =>
    set({
      simulationTime: time,
    }),

  setSimulationSnapshots: (snapshots) =>
    set({
      simulationSnapshots: snapshots,
    }),

  setSimulationMeasurements: (measurements) =>
    set({
      simulationMeasurements: measurements,
    }),

  setSavedExperiments: (experiments) =>
    set({
      savedExperiments: experiments,
    }),

  setSavedRuns: (runs) =>
    set({
      savedRuns: runs,
    }),

  setExperimentHistoryLoading: (loading) =>
    set({
      experimentHistoryLoading: loading,
    }),

  setSelectedSavedExperimentId: (id) =>
    set({
      selectedSavedExperimentId: id,
    }),

  setAIExplanation: (explanation) =>
    set({
      aiExplanation: explanation,
    }),

  setAILoading: (loading) =>
    set({
      aiLoading: loading,
    }),

  setAIError: (error) =>
    set({
      aiError: error,
    }),

  clearAIState: () =>
    set({
      aiExplanation: null,
      aiLoading: false,
      aiError: null,
    }),

  resetCameraView: () =>
    set((state) => ({
      cameraResetKey: state.cameraResetKey + 1,
    })),
  setSelectedExperiment: (experiment) =>
    set({
      selectedExperiment: experiment,
      genericConfig: getDefaultConfigForExperiment(experiment),
      configurationDirty: false,
      simulationRunning: false,
      simulationCompleted: false,
      simulationTime: 0,
      simulationSnapshots: [],
      simulationMeasurements: [],
      simulationError: null,
      simulationInitializing: false,
      aiExplanation: null,
      aiLoading: false,
      aiError: null,
    }),
  setGenericConfig: (config) =>
    set((state) => ({
      genericConfig: config,
      configurationDirty: true,
      simulationRunning: false,
      simulationCompleted: false,
      simulationTime: 0,
      simulationSnapshots: [],
      simulationMeasurements: [],
      simulationError: null,
      simulationInitializing: false,
      aiExplanation: null,
      aiLoading: false,
      aiError: null,
      replayKey: state.replayKey + 1,
    })),

  loadExperimentConfig: (experiment) =>
    set((state) => {
      const experimentType = experiment.experimentType && hasExperimentConfigSchema(experiment.experimentType)
        ? experiment.experimentType as ExperimentType
        : state.selectedExperiment;
      return {
        experimentName: experiment.name,
        experimentDescription: experiment.description || "",
        selectedExperiment: experimentType,
        genericConfig: normalizeExperimentConfig(experimentType, experiment.configuration),
        configurationDirty: false,
        simulationRunning: false,
        simulationCompleted: false,
        simulationTime: 0,
        simulationSnapshots: [],
        simulationMeasurements: [],
        simulationError: null,
        simulationInitializing: false,
        aiExplanation: null,
        aiLoading: false,
        aiError: null,
        replayKey: state.replayKey + 1,
        editMode: "edit",
      };
    }),

  setExperimentName: (name) =>
    set({
      experimentName: name,
    }),

  setExperimentDescription: (description) =>
    set({
      experimentDescription: description,
    }),
}));
