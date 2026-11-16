import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { generateScene } from '../../lib/ai';
import { getSavedSandboxScenes, normalizeSandboxScene, saveSandboxScene, updateExperiment } from '../../lib/experiments';
import { saveCompletedGenericRun } from '../../lib/runs';
import { extractSandboxMeasurements } from '../../modules/physics/calculations/sandboxMeasurements';
import { DEFAULT_FIXED_STEP_SECONDS } from '../../modules/physics/calculations/fixedStepAccumulator';
import type { SceneDocument, SceneObject, SceneObjectType } from '../../modules/physics/types/scene';
import type { SandboxScenario } from '../../physics/scenarios/sandbox';

export const palette: SceneObjectType[] = ['ball', 'box', 'ramp', 'platform', 'wall'];
export const blankScene: SceneDocument = { version: 1, gravity: 9.81, objects: [] };

export function makeSceneObject(type: SceneObjectType, id: string, index = 0): SceneObject {
  const x = (index % 4) * 1.8 - 2.7;
  return {
    id,
    type,
    position: [x, 2, 0],
    rotation: [0, type === 'ramp' ? -0.25 : 0, 0],
    size: type === 'ball' ? [0.7, 0.7, 0.7] : type === 'platform' ? [4, 0.35, 2] : type === 'wall' ? [0.35, 3, 3] : [1, 1, 1],
    mass: 1,
    isStatic: ['platform', 'wall', 'ramp'].includes(type),
    friction: 0.6,
    restitution: type === 'ball' ? 0.55 : 0.2,
    initialVelocity: [0, 0, 0],
    color: type === 'ball' ? '#f6ad55' : '#60a5fa',
  };
}

export function useSandboxScene() {
  const [document, setDocument] = useState<SceneDocument>(blankScene);
  const [selected, setSelected] = useState<string | null>(null);
  const [scenario, setScenario] = useState<SandboxScenario | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Ready');
  const [sceneName, setSceneName] = useState('My physics scene');
  const [savedExperimentId, setSavedExperimentId] = useState<string | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const [saved, setSaved] = useState<Array<{ id: string; name: string; configuration: unknown }>>([]);
  const [measurements, setMeasurements] = useState({ energy: 0, speeds: [] as Array<{ id: string; speed: number }> });
  const [history, setHistory] = useState<SceneDocument[]>([]);
  const [future, setFuture] = useState<SceneDocument[]>([]);
  const [prompt, setPrompt] = useState('');
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptError, setPromptError] = useState('');
  const current = useMemo(() => document.objects.find((object) => object.id === selected) ?? null, [document, selected]);
  const scenarioRef = useRef<SandboxScenario | null>(null);
  const buildGenerationRef = useRef(0);
  const startedAtRef = useRef<string | null>(null);

  const buildRuntime = useCallback(async (scene: SceneDocument) => {
    const generation = ++buildGenerationRef.current;
    scenarioRef.current?.dispose();
    scenarioRef.current = null;
    setScenario(null);
    setRunning(false);
    let pendingRuntime: SandboxScenario | null = null;
    try {
      const { SandboxScenario: Runtime } = await import('../../physics/scenarios/sandbox');
      pendingRuntime = new Runtime(scene);
      await pendingRuntime.initialize();
      if (generation !== buildGenerationRef.current) {
        pendingRuntime.dispose();
        pendingRuntime = null;
        return;
      }
      scenarioRef.current = pendingRuntime;
      setScenario(pendingRuntime);
      pendingRuntime = null;
      setStatus('Physics engine ready');
    } catch (error) {
      pendingRuntime?.dispose();
      if (generation === buildGenerationRef.current) {
        setStatus(error instanceof Error ? error.message : 'Could not initialize physics');
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void buildRuntime(blankScene); }, 0);
    return () => {
      window.clearTimeout(timer);
      buildGenerationRef.current += 1;
      scenarioRef.current?.dispose();
      scenarioRef.current = null;
    };
  }, [buildRuntime]);

  useEffect(() => {
    if (!scenario) return undefined;
    const timer = window.setInterval(() => {
      const result = extractSandboxMeasurements(document, scenario.getState());
      setMeasurements({
        energy: result.totalKineticEnergy.value,
        speeds: result.objectSpeeds.map(({ id, speed }) => ({ id, speed })),
      });
      if (running && scenario.lifecycle !== 'RUNNING') setRunning(false);
    }, 100);
    return () => window.clearInterval(timer);
  }, [document, running, scenario]);

  const replaceScene = useCallback((next: SceneDocument, message?: string) => {
    setHistory((items) => [...items.slice(-49), document]);
    setFuture([]);
    setDocument(next);
    setHasRun(false);
    startedAtRef.current = null;
    if (message) setStatus(message);
    void buildRuntime(next);
  }, [buildRuntime, document]);

  const updateObject = useCallback((key: keyof SceneObject, value: unknown) => {
    const next = { ...document, objects: document.objects.map((object) => object.id === selected ? { ...object, [key]: value } as SceneObject : object) };
    replaceScene(next);
  }, [document, replaceScene, selected]);

  const addObject = useCallback((type: SceneObjectType, position?: [number, number, number]) => {
    const object = makeSceneObject(type, crypto.randomUUID(), document.objects.length);
    if (position) object.position = position;
    replaceScene({ ...document, objects: [...document.objects, object] });
    setSelected(object.id);
  }, [document, replaceScene]);

  const removeObject = useCallback(() => {
    if (!selected) return;
    replaceScene({ ...document, objects: document.objects.filter((object) => object.id !== selected) });
    setSelected(null);
  }, [document, replaceScene, selected]);

  const duplicateObject = useCallback(() => {
    if (!current) return;
    const copy = { ...current, id: crypto.randomUUID(), position: [current.position[0] + 1, current.position[1], current.position[2]] as [number, number, number] };
    replaceScene({ ...document, objects: [...document.objects, copy] });
    setSelected(copy.id);
  }, [current, document, replaceScene]);

  const undo = useCallback(() => {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory((items) => items.slice(0, -1));
    setFuture((items) => [...items, document]);
    setDocument(previous);
    setSelected(null);
    void buildRuntime(previous);
  }, [buildRuntime, document, history]);

  const redo = useCallback(() => {
    const next = future.at(-1);
    if (!next) return;
    setFuture((items) => items.slice(0, -1));
    setHistory((items) => [...items, document]);
    setDocument(next);
    setSelected(null);
    void buildRuntime(next);
  }, [buildRuntime, document, future]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Delete' && selected) removeObject();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [redo, removeObject, selected, undo]);

  const runPrompt = useCallback(async () => {
    setPromptError('');
    setPromptLoading(true);
    try {
      const generated = await generateScene(prompt);
      const normalized = normalizeSandboxScene(generated);
      if (!normalized) throw new Error('The generated scene failed validation. Try describing simpler objects.');
      setSavedExperimentId(null);
      replaceScene(normalized, 'Generated scene ready');
      setSelected(null);
    } catch (error) {
      setPromptError(error instanceof Error ? error.message : 'Could not generate a scene.');
    } finally {
      setPromptLoading(false);
    }
  }, [prompt, replaceScene]);

  const control = useCallback((action: 'run' | 'pause' | 'reset') => {
    if (!scenario) return;
    if (action === 'run') {
      if (scenario.lifecycle === 'PAUSED') scenario.resume();
      else if (scenario.lifecycle === 'READY') scenario.start();
      else { scenario.reset(); scenario.start(); }
      startedAtRef.current ??= new Date().toISOString();
      setHasRun(true);
      setRunning(true);
    }
    if (action === 'pause') {
      if (scenario.lifecycle === 'RUNNING') scenario.pause();
      setRunning(false);
    }
    if (action === 'reset') { scenario.reset(); setRunning(false); setHasRun(false); startedAtRef.current = null; setMeasurements({ energy: 0, speeds: [] }); }
  }, [scenario]);

  const loadSaved = useCallback(async () => {
    try {
      const rows = await getSavedSandboxScenes();
      setSaved(rows.map((row) => ({ id: row.id, name: row.name, configuration: row.configuration })));
    } catch {
      setStatus('Could not load saved scenes');
    }
  }, []);

  const save = useCallback(async () => {
    try {
      const savedExperiment = savedExperimentId
        ? await updateExperiment(savedExperimentId, { name: sceneName, description: 'VERTEX sandbox scene', experimentType: 'sandbox', configuration: document })
        : await saveSandboxScene(sceneName, document);
      setSavedExperimentId(savedExperiment.id);
      setStatus('Scene saved');
      await loadSaved();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Sign in to save scenes');
    }
  }, [document, loadSaved, savedExperimentId, sceneName]);

  const saveRun = useCallback(async () => {
    if (!scenario || running || !hasRun || scenario.getState().simulationTime <= 0) {
      setStatus('Pause a simulation after it has advanced before saving its run');
      return;
    }
    try {
      let experimentId = savedExperimentId;
      if (!experimentId) {
        const savedExperiment = await saveSandboxScene(sceneName, document);
        experimentId = savedExperiment.id;
        setSavedExperimentId(experimentId);
        await loadSaved();
      } else {
        await updateExperiment(experimentId, {
          name: sceneName,
          description: 'VERTEX sandbox scene',
          experimentType: 'sandbox',
          configuration: document,
        });
      }
      const completedAt = new Date().toISOString();
      const snapshot = scenario.getState();
      const measurementsResult = extractSandboxMeasurements(document, snapshot);
      await saveCompletedGenericRun(
        experimentId,
        {
          schemaVersion: 1,
          engine: 'Rapier',
          enginePackage: '@dimforge/rapier3d-compat',
          engineVersion: '0.19.3',
          fixedTimeStepSeconds: DEFAULT_FIXED_STEP_SECONDS,
          simulationTimeSeconds: snapshot.simulationTime,
          measurements: measurementsResult,
          finalSnapshot: snapshot,
          trajectory: scenario.getTrajectory(),
          events: scenario.drainEvents(),
          completedAt,
        },
        {
          sceneVersion: document.version,
          configuration: document,
          gravityMetersPerSecondSquared: document.gravity,
          fixedTimeStepSeconds: DEFAULT_FIXED_STEP_SECONDS,
          startedAt: startedAtRef.current ?? completedAt,
        },
      );
      setStatus('Simulation run saved with reproducibility data');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save simulation run');
    }
  }, [document, hasRun, loadSaved, running, savedExperimentId, scenario, sceneName]);

  const loadScene = useCallback((value: unknown, experimentId?: string) => {
    const normalized = normalizeSandboxScene(value);
    if (!normalized) { setStatus('Saved scene is invalid or uses unsupported joints'); return; }
    replaceScene(normalized, 'Scene loaded');
    setSavedExperimentId(experimentId ?? null);
    setSelected(null);
  }, [replaceScene]);

  return { document, current, selected, setSelected, scenario, running, status, sceneName, setSceneName, saved, measurements, prompt, setPrompt, promptLoading, promptError, history, future, hasRun, updateObject, addObject, removeObject, duplicateObject, undo, redo, runPrompt, control, save, saveRun, loadSaved, loadScene };
}
