import { supabase } from './supabase';

export interface AIExplanationPayload {
  experiment: {
    name: string;
    description: string;
    experiment_type: string;
    configuration: Record<string, unknown>;
  };
  result: {
    measurements: Array<Record<string, unknown>>;
  };
}

export async function generateAIExplanation(
  experiment: AIExplanationPayload['experiment'],
  result: AIExplanationPayload['result'],
  question?: string
): Promise<string> {
  if (!experiment || !result || !result.measurements || result.measurements.length === 0) {
    throw new Error('Complete simulation measurements are required to generate an AI explanation.');
  }

  try {
    const body: Record<string, unknown> = {
      experiment,
      result,
    };

    if (question !== undefined && question.trim().length > 0) {
      body.question = question.trim();
    }

    const { data, error } = await supabase.functions.invoke('ai-explainer', {
      body,
    });

    if (error) {
      const message = error.message || '';
      if (
        message.includes('Failed to fetch') ||
        message.includes('FunctionsFetchError') ||
        message.includes('supabaseUrl is required')
      ) {
        throw new Error('AI Explainer service is currently unavailable. Please verify connection or Supabase configuration.');
      }
      throw new Error(message || 'Failed to generate AI explanation.');
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    if (!data?.explanation || typeof data.explanation !== 'string') {
      throw new Error('The AI service did not return a valid explanation.');
    }

    return data.explanation;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('An unexpected error occurred while communicating with the AI service.', { cause: err });
  }
}
