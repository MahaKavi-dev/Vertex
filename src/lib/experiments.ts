import { supabase } from './supabase';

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

  return data;
}
