import { supabase } from './supabase';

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