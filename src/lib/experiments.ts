import { supabase } from './supabase';
import type { ProjectileMotionConfig } from '../modules/physics/types/experiment';

export interface SavedExperiment {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  experiment_type: string;
  configuration: ProjectileMotionConfig;
  created_at: string;
  updated_at: string;
}

export async function saveExperiment(
  name: string,
  description: string,
  experimentType: string,
  configuration: Record<string, unknown>
) {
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

  return data as SavedExperiment;
}

export async function getSavedExperiments(): Promise<SavedExperiment[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from('experiments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as SavedExperiment[]) ?? [];
}

export async function getExperimentById(
  id: string
): Promise<SavedExperiment | null> {
  const { data, error } = await supabase
    .from('experiments')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return data as SavedExperiment;
}

/**
 * Backwards-compatible alias used by older code.
 */
export async function getExperiments(): Promise<SavedExperiment[]> {
  return getSavedExperiments();
}

/**
 * Backwards-compatible alias used by older code.
 */
export async function getExperiment(
  id: string
): Promise<SavedExperiment | null> {
  return getExperimentById(id);
}

export async function updateExperiment(
  id: string,
  updates: {
    name?: string;
    description?: string;
    experimentType?: string;
    configuration?: Record<string, unknown>;
  }
): Promise<SavedExperiment> {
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

  return data as SavedExperiment;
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