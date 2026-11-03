import { describe, expect, it, vi, beforeEach } from 'vitest';
import { generateAIExplanation, generateScene } from '../../src/lib/ai';
import { supabase } from '../../src/lib/supabase';

vi.mock('../../src/lib/supabase', () => {
  const mockFunctions = {
    invoke: vi.fn(),
  };

  return {
    supabase: {
      functions: mockFunctions,
    },
  };
});

describe('ai.ts AI Explanation Service Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const validExperiment = {
    name: 'Inclined Plane with Friction',
    description: 'Testing sliding block on wooden ramp',
    experiment_type: 'incline_with_friction',
    configuration: { angle: 30, friction: 0.2, mass: 1 },
  };

  const validResult = {
    measurements: [
      { id: 'acceleration', label: 'Acceleration', value: 3.24, unit: 'm/s²' },
      { id: 'final_velocity', label: 'Final Velocity', value: 5.7, unit: 'm/s' },
    ],
  };

  it('rejects if measurements are empty', async () => {
    await expect(
      generateAIExplanation(validExperiment, { measurements: [] })
    ).rejects.toThrow('Complete simulation measurements are required');
  });

  it('invokes supabase function without question and returns explanation', async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: {
        explanation: 'The block accelerated down the incline due to the parallel component of gravity exceeding kinetic friction.',
      },
      error: null,
    });

    const explanation = await generateAIExplanation(validExperiment, validResult);

    expect(explanation).toContain('The block accelerated down the incline');
    expect(supabase.functions.invoke).toHaveBeenCalledWith('ai-explainer', {
      body: {
        experiment: validExperiment,
        result: validResult,
      },
    });
  });

  it('invokes supabase function with custom question when provided', async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: {
        explanation: 'At 30 degrees, static friction is overcome because tan(30) > 0.2.',
      },
      error: null,
    });

    const customQuestion = 'Why did the block begin sliding immediately?';
    const explanation = await generateAIExplanation(validExperiment, validResult, customQuestion);

    expect(explanation).toContain('At 30 degrees');
    expect(supabase.functions.invoke).toHaveBeenCalledWith('ai-explainer', {
      body: {
        experiment: validExperiment,
        result: validResult,
        question: customQuestion,
      },
    });
  });

  it('handles service unavailable error gracefully', async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({
      data: null,
      error: new Error('FunctionsFetchError: Failed to fetch') as unknown as null,
    });

    await expect(
      generateAIExplanation(validExperiment, validResult)
    ).rejects.toThrow('AI Explainer service is currently unavailable');
  });

  describe('generateScene', () => {
    it('throws when prompt is empty or blank', async () => {
      await expect(generateScene('')).rejects.toThrow('Prompt cannot be empty');
      await expect(generateScene('   ')).rejects.toThrow('Prompt cannot be empty');
    });

    it('invokes ai-scene Edge Function and returns scene JSON', async () => {
      const mockScene = {
        version: 2,
        gravity: 9.81,
        objects: [
          {
            id: 'ball-1',
            type: 'ball',
            position: [0, 15, 0],
            rotation: [0, 0, 0],
            size: [1, 1, 1],
            mass: 2,
            isStatic: false,
            friction: 0.3,
            restitution: 0.7,
            initialVelocity: [0, 0, 0],
            color: '#3b82f6',
          },
        ],
        joints: [],
      };

      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { scene: mockScene },
        error: null,
      });

      const result = await generateScene('a 2 kg ball dropped from 15 m');
      expect(result).toEqual(mockScene);
      expect(supabase.functions.invoke).toHaveBeenCalledWith('ai-scene', {
        body: { prompt: 'a 2 kg ball dropped from 15 m' },
      });
    });

    it('handles function error response gracefully', async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { error: 'Rate limit exceeded' },
        error: null,
      });

      await expect(generateScene('a ball dropped')).rejects.toThrow('Rate limit exceeded');
    });

    it('handles connection / fetch failures gracefully', async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: null,
        error: new Error('FunctionsFetchError: Failed to fetch') as unknown as null,
      });

      await expect(generateScene('a ball dropped')).rejects.toThrow('AI Scene generator service is currently unavailable');
    });
  });
});
