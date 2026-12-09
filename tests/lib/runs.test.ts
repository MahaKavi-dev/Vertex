import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  saveRun,
  getSavedRuns,
  getRunsByExperimentId,
  getRun,
  updateRunResult,
  saveCompletedGenericRun,
  type SavedRun,
} from '../../src/lib/runs';

const { mockFrom } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
}));

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: mockFrom,
  },
}));

describe('runs.ts persistence service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockRun: SavedRun = {
    id: 'run-123',
    experiment_id: 'exp-456',
    status: 'COMPLETED',
    input_data: { angle: 45, initialVelocity: 20 },
    result_data: { range: 40.8, flightTime: 2.88 },
    created_at: '2026-10-22T10:00:00Z',
    experiments: {
      id: 'exp-456',
      name: 'Projectile Motion',
      experiment_type: 'projectile_motion',
    },
  };

  it('saves a generic completed run to experiment_runs table', async () => {
    const mockInsert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: mockRun, error: null }),
      }),
    });

    mockFrom.mockReturnValue({ insert: mockInsert });

    const run = await saveCompletedGenericRun(
      'exp-456',
      { range: 40.8, flightTime: 2.88 },
      { angle: 45, initialVelocity: 20 }
    );

    expect(run).toEqual(mockRun);
    expect(mockFrom).toHaveBeenCalledWith('experiment_runs');
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
      experiment_id: 'exp-456',
      status: 'COMPLETED',
      input_data: { angle: 45, initialVelocity: 20 },
      result_data: { range: 40.8, flightTime: 2.88 },
      started_at: expect.any(String),
      completed_at: expect.any(String),
    }));
  });

  it('fetches all saved runs ordered by created_at descending', async () => {
    const mockRange = vi.fn().mockResolvedValue({
      data: [mockRun],
      error: null,
    });
    const mockOrder = vi.fn().mockReturnValue({ range: mockRange });
    const mockSelect = vi.fn().mockReturnValue({
      order: mockOrder,
    });

    mockFrom.mockReturnValue({ select: mockSelect });

    const runs = await getSavedRuns();

    expect(runs).toEqual([mockRun]);
    expect(mockFrom).toHaveBeenCalledWith('experiment_runs');
    expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(mockRange).toHaveBeenCalledWith(0, 499);
  });

  it('fetches runs filtered by experimentId', async () => {
    const mockRange = vi.fn().mockResolvedValue({ data: [mockRun], error: null });
    const mockOrder = vi.fn().mockReturnValue({ range: mockRange });
    const mockEq = vi.fn().mockReturnValue({
      order: mockOrder,
    });
    const mockSelect = vi.fn().mockReturnValue({
      eq: mockEq,
    });

    mockFrom.mockReturnValue({ select: mockSelect });

    const runs = await getRunsByExperimentId('exp-456');

    expect(runs).toEqual([mockRun]);
    expect(mockEq).toHaveBeenCalledWith('experiment_id', 'exp-456');
    expect(mockRange).toHaveBeenCalledWith(0, 499);
  });

  it('fetches a single run by its ID', async () => {
    const mockSingle = vi.fn().mockResolvedValue({
      data: mockRun,
      error: null,
    });
    const mockEq = vi.fn().mockReturnValue({
      single: mockSingle,
    });
    const mockSelect = vi.fn().mockReturnValue({
      eq: mockEq,
    });

    mockFrom.mockReturnValue({ select: mockSelect });

    const run = await getRun('run-123');

    expect(run).toEqual(mockRun);
    expect(mockEq).toHaveBeenCalledWith('id', 'run-123');
  });

  it('updates an existing run result and sets status to COMPLETED', async () => {
    const mockSingle = vi.fn().mockResolvedValue({
      data: { ...mockRun, status: 'COMPLETED' },
      error: null,
    });
    const mockSelect = vi.fn().mockReturnValue({
      single: mockSingle,
    });
    const mockEq = vi.fn().mockReturnValue({
      select: mockSelect,
    });
    const mockUpdate = vi.fn().mockReturnValue({
      eq: mockEq,
    });

    mockFrom.mockReturnValue({ update: mockUpdate });

    const updated = await updateRunResult('run-123', mockRun.result_data as never);

    expect(updated).toBeDefined();
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'COMPLETED',
        result_data: mockRun.result_data,
      })
    );
  });

  it('throws an error when saveRun database operation fails', async () => {
    const mockInsert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: null,
          error: new Error('Database insert failed'),
        }),
      }),
    });

    mockFrom.mockReturnValue({ insert: mockInsert });

    await expect(saveRun('exp-456', 'FAILED')).rejects.toThrow('Database insert failed');
  });
});
