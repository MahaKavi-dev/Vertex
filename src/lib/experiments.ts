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

export async function getExperiments() {
  const { data, error } = await supabase
    .from('experiments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data;
}

export async function getExperiment(id: string) {
  const { data, error } = await supabase
    .from('experiments')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateExperiment(
  id: string,
  updates: {
    name?: string;
    description?: string;
    experimentType?: string;
    configuration?: Record<string, unknown>;
  }
) {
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

  return data;
}

export async function deleteExperiment(id: string) {
  const { error } = await supabase
    .from('experiments')
    .delete()
    .eq('id', id);

  if (error) {
    throw error;
  }
}