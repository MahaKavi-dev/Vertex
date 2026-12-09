import { supabase } from './supabase';
import type { ProjectileMotionConfig } from '../modules/physics/types/experiment';
import type { SceneDocument } from '../modules/physics/types/scene';
import { validateSceneDocument } from '../modules/physics/validation/sceneValidator';

export interface SceneJointLike {
  id: string;
  type: string;
  objectA: string;
  objectB: string | null;
  anchorA: [number, number, number];
  anchorB: [number, number, number];
  restLength: number;
  stiffness: number;
  damping: number;
}

export interface SceneDocumentV2Like {
  version: 2;
  gravity: number;
  objects: SceneDocument['objects'];
  joints: SceneJointLike[];
}

function isSceneV2Like(val: unknown): val is SceneDocumentV2Like {
  if (!val || typeof val !== 'object') return false;
  const scene = val as Partial<SceneDocumentV2Like>;
  // V2 joint data is not yet part of the sandbox runtime. Only migrate V2
  // documents with no joints; never silently discard physics constraints.
  return scene.version === 2 && Array.isArray(scene.joints) && scene.joints.length === 0 &&
    validateSceneDocument({ ...scene, version: 1 });
}

export function normalizeSandboxScene(value: unknown): SceneDocument | null {
  if (validateSceneDocument(value)) return value;
  if (isSceneV2Like(value)) {
    const scene = { ...value, version: 1 } as unknown as Record<string, unknown>;
    delete scene.joints;
    return scene as unknown as SceneDocument;
  }
  return null;
}

export function isValidSandboxScene(value: unknown): boolean {
  return normalizeSandboxScene(value) !== null;
}


export type ExperimentConfiguration = Record<string, unknown> | ProjectileMotionConfig;

export interface SavedExperiment<T = ExperimentConfiguration> {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  experiment_type: string;
  configuration: T;
  created_at: string;
  updated_at: string;
}

export async function saveExperiment<T = Record<string, unknown>>(
  name: string,
  description: string,
  experimentType: string,
  configuration: T
): Promise<SavedExperiment<T>> {
  if (experimentType === 'sandbox' && !isValidSandboxScene(configuration)) {
    throw new Error('Sandbox configuration must be a valid SceneDocument (v1 or v2).');
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('User is not authenticated');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) {
    const { error: profileErr } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        display_name:
          user.user_metadata?.display_name ||
          user.email ||
          'Student Researcher',
      },
      { onConflict: 'id' }
    );

    if (profileErr) {
      console.error('Failed to create user profile:', profileErr);
      throw profileErr;
    }
  }

  const { data, error } = await supabase
    .from('experiments')
    .insert({
      user_id: user.id,
      name,
      description,
      experiment_type: experimentType,
      configuration,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as SavedExperiment<T>;
}

export async function saveSandboxScene(name: string, scene: SceneDocument): Promise<SavedExperiment<SceneDocument>> {
  return saveExperiment<SceneDocument>(name, 'VERTEX sandbox scene', 'sandbox', scene);
}

export async function getSavedSandboxScenes(): Promise<SavedExperiment<SceneDocument>[]> {
  const rows = await getSavedExperiments<SceneDocument>();
  return rows.flatMap((row) => {
    if (row.experiment_type !== 'sandbox') return [];
    const configuration = normalizeSandboxScene(row.configuration);
    return configuration ? [{ ...row, configuration }] : [];
  });
}

export async function getSavedExperiments<T = ExperimentConfiguration>(): Promise<SavedExperiment<T>[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const pageSize = 500;
  const rows: SavedExperiment<T>[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('experiments')
      .select('*')
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    const page = (data as SavedExperiment<T>[]) ?? [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }

  return rows;
}

export async function getExperimentById<T = ExperimentConfiguration>(
  id: string
): Promise<SavedExperiment<T> | null> {
  const { data, error } = await supabase
    .from('experiments')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return data as SavedExperiment<T>;
}

/**
 * Backwards-compatible alias used by older code.
 */
export async function getExperiments<T = ExperimentConfiguration>(): Promise<SavedExperiment<T>[]> {
  return getSavedExperiments<T>();
}

/**
 * Backwards-compatible alias used by older code.
 */
export async function getExperiment<T = ExperimentConfiguration>(
  id: string
): Promise<SavedExperiment<T> | null> {
  return getExperimentById<T>(id);
}

export async function updateExperiment<T = ExperimentConfiguration>(
  id: string,
  updates: {
    name?: string;
    description?: string;
    experimentType?: string;
    configuration?: T;
  }
): Promise<SavedExperiment<T>> {
  const { data, error } = await supabase
    .from('experiments')
    .update({
      ...(updates.name !== undefined && { name: updates.name }),
      ...(updates.description !== undefined && {
        description: updates.description,
      }),
      ...(updates.experimentType !== undefined && {
        experiment_type: updates.experimentType,
      }),
      ...(updates.configuration !== undefined && {
        configuration: updates.configuration,
      }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as SavedExperiment<T>;
}

export async function deleteExperiment(id: string): Promise<void> {
  const { error } = await supabase
    .from('experiments')
    .delete()
    .eq('id', id);

  if (error) {
    throw error;
  }
}
