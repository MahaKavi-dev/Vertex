import type {
  ExperimentResult,
  ProjectileMotionExperiment,
  MeasurementResult,
} from '../modules/physics/types/experiment';

import { createProjectileMotionResult } from '../modules/physics/validation/experimentValidator';

import { supabase } from './supabase';

export interface SavedRun {
  id: string;
  experiment_id: string;
  status: string;
  input_data: Record<string, unknown>;
  result_data: Record<string, unknown> | null;
  error_message?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  experiments?: {
    id: string;
    name: string;
    experiment_type: string;
  } | null;
}

export async function saveRun(
  experimentId: string,
  status: string,
  inputData: Record<string, unknown> = {},
  resultData?: Record<string, unknown>,
  timestamps?: { startedAt?: string; completedAt?: string },
) {
  const { data, error } = await supabase
    .from('experiment_runs')
    .insert({
      experiment_id: experimentId,
      status,
      input_data: inputData,
      result_data: resultData ?? null,
      ...(timestamps?.startedAt ? { started_at: timestamps.startedAt } : {}),
      ...(timestamps?.completedAt ? { completed_at: timestamps.completedAt } : {}),
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as SavedRun;
}

export async function getSavedRuns(): Promise<SavedRun[]> {
  const pageSize = 500;
  const rows: SavedRun[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('experiment_runs')
      .select(`
        id,
        experiment_id,
        status,
        input_data,
        result_data,
        error_message,
        started_at,
        completed_at,
        created_at,
        experiments (
          id,
          name,
          experiment_type
        )
      `)
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    const page = (data as unknown as SavedRun[]) ?? [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

export async function getRunsByExperimentId(
  experimentId: string
): Promise<SavedRun[]> {
  const pageSize = 500;
  const rows: SavedRun[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('experiment_runs')
      .select('*')
      .eq('experiment_id', experimentId)
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw error;
    const page = (data as SavedRun[]) ?? [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

export async function getRun(id: string) {
  const { data, error } = await supabase
    .from('experiment_runs')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateRunResult(
  id: string,
  resultData: ExperimentResult,
  status = 'COMPLETED'
) {
  const { data, error } = await supabase
    .from('experiment_runs')
    .update({
      result_data: resultData,
      status,
      completed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function saveCompletedRun(
  experimentId: string,
  experiment: ProjectileMotionExperiment,
  measurements: readonly MeasurementResult[],
  inputData: Record<string, unknown> = {}
) {
  const result = createProjectileMotionResult(experiment, measurements);

  if (!result.valid || !result.result) {
    throw new Error(
      result.errors.map((error) => error.message).join('; ')
    );
  }

  const completedAt = new Date().toISOString();
  const startedAt = typeof inputData.startedAt === 'string' ? inputData.startedAt : completedAt;
  return saveRun(
    experimentId,
    'COMPLETED',
    inputData,
    result.result,
    { startedAt, completedAt },
  );
}

export async function saveCompletedGenericRun(
  experimentId: string,
  resultData: Record<string, unknown>,
  inputData: Record<string, unknown> = {}
) {
  const completedAt = typeof resultData.completedAt === 'string' ? resultData.completedAt : new Date().toISOString();
  const startedAt = typeof inputData.startedAt === 'string' ? inputData.startedAt : completedAt;
  return saveRun(
    experimentId,
    'COMPLETED',
    inputData,
    resultData,
    { startedAt, completedAt },
  );
}
