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
  resultData?: Record<string, unknown>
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

  return data as SavedRun;
}

export async function getSavedRuns(): Promise<SavedRun[]> {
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

  return (data as unknown as SavedRun[]) ?? [];
}

export async function getRunsByExperimentId(experimentId: string): Promise<SavedRun[]> {
  const { data, error } = await supabase
    .from('experiment_runs')
    .select('*')
    .eq('experiment_id', experimentId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as SavedRun[]) ?? [];
}