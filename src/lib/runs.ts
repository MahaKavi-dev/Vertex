import type {
  ExperimentResult,
  ProjectileMotionExperiment,
  MeasurementResult,
} from '../modules/physics/types/experiment';

import { createProjectileMotionResult } from '../modules/physics/validation/experimentValidator';

import { supabase } from './supabase';

export async function saveRun(
  experimentId: string,
  status: string,
  inputData: Record<string, unknown> = {},
  resultData?: ExperimentResult
) {
  const { data, error } = await supabase
    .from('experiment_runs')
    .insert({
      experiment_id: experimentId,
      status,
      input_data: inputData,
      result_data: resultData ?? null,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getSavedRuns() {
  const { data, error } = await supabase
    .from('experiment_runs')
    .select(`
      id,
      status,
      input_data,
      result_data,
      created_at,
      experiments (
        id,
        name,
        experiment_type
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data;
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

  return saveRun(
    experimentId,
    'COMPLETED',
    inputData,
    result.result
  );
}