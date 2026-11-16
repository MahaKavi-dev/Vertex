import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  saveExperiment,
  getSavedExperiments,
  getExperimentById,
  updateExperiment,
  deleteExperiment,
  normalizeSandboxScene,
  type SavedExperiment,
} from '../../src/lib/experiments';

const { mockGetUser, mockFrom } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
}));

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  },
}));


describe('sandbox scene schema normalization', () => {
  const object = {
    id: 'ball-1', type: 'ball', position: [0, 2, 0], rotation: [0, 0, 0],
    size: [1, 1, 1], mass: 2, isStatic: false, friction: 0.5,
    restitution: 0.4, initialVelocity: [0, 0, 0], color: '#ffffff',
  };

  it('accepts v1 scenes unchanged', () => {
    const scene = { version: 1, gravity: 9.81, objects: [object] };
    expect(normalizeSandboxScene(scene)).toEqual(scene);
  });

  it('migrates legacy v2 scenes only when they contain no joints', () => {
    expect(normalizeSandboxScene({ version: 2, gravity: 9.81, objects: [object], joints: [] }))
      .toEqual({ version: 1, gravity: 9.81, objects: [object] });
    expect(normalizeSandboxScene({ version: 2, gravity: 9.81, objects: [object], joints: [{ id: 'joint-1' }] }))
      .toBeNull();
  });
});

describe('experiments.ts generic experiment persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('saves an experiment with generic configuration for non-projectile experiment types', async () => {
    const mockUser = { id: 'user-abc-123', email: 'test@vertex.lab' };
    mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });

    const mockProfileSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: mockUser.id } }),
      }),
    });

    const insertedData: SavedExperiment<{ mass: number; height: number; dragCoefficient: number }> = {
      id: 'exp-dyn-1',
      user_id: mockUser.id,
      name: 'Free Fall Dynamics',
      description: 'Dropping objects in vacuum vs air',
      experiment_type: 'falling_object',
      configuration: { mass: 5, height: 100, dragCoefficient: 0.1 },
      created_at: '2026-10-10T10:00:00Z',
      updated_at: '2026-10-10T10:00:00Z',
    };

    const mockExperimentInsert = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: insertedData, error: null }),
      }),
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return { select: mockProfileSelect };
      }
      if (table === 'experiments') {
        return { insert: mockExperimentInsert };
      }
      return {};
    });

    const result = await saveExperiment(
      'Free Fall Dynamics',
      'Dropping objects in vacuum vs air',
      'falling_object',
      { mass: 5, height: 100, dragCoefficient: 0.1 }
    );

    expect(result.id).toBe('exp-dyn-1');
    expect(result.experiment_type).toBe('falling_object');
    expect(result.configuration.mass).toBe(5);
    expect(result.configuration.height).toBe(100);
    expect(mockExperimentInsert).toHaveBeenCalledWith({
      user_id: mockUser.id,
      name: 'Free Fall Dynamics',
      description: 'Dropping objects in vacuum vs air',
      experiment_type: 'falling_object',
      configuration: { mass: 5, height: 100, dragCoefficient: 0.1 },
    });
  });

  it('saves an incline plane experiment with ramp angle and friction coefficient', async () => {
    const mockUser = { id: 'user-incline', email: 'physics@vertex.lab' };
    mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });

    const mockProfileSelect = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: mockUser.id } }),
      }),
    });

    const inclineConfig = { angle: 30, friction: 0.25, rampLength: 10, mass: 2 };

    const insertedData: SavedExperiment<typeof inclineConfig> = {
      id: 'exp-inc-1',
      user_id: mockUser.id,
      name: 'Ramp Friction Study',
      description: 'Measuring acceleration on inclined surface',
      experiment_type: 'incline_with_friction',
      configuration: inclineConfig,
      created_at: '2026-10-10T11:00:00Z',
      updated_at: '2026-10-10T11:00:00Z',
    };

    mockFrom.mockImplementation((table: string) => {
      if (table === 'profiles') {
        return { select: mockProfileSelect };
      }
      if (table === 'experiments') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: insertedData, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const result = await saveExperiment(
      'Ramp Friction Study',
      'Measuring acceleration on inclined surface',
      'incline_with_friction',
      inclineConfig
    );

    expect(result.experiment_type).toBe('incline_with_friction');
    expect(result.configuration.angle).toBe(30);
    expect(result.configuration.friction).toBe(0.25);
  });

  it('retrieves saved experiments including multiple experiment types', async () => {
    const mockUser = { id: 'user-abc-123' };
    mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });

    const savedList: SavedExperiment[] = [
      {
        id: '1',
        user_id: 'user-abc-123',
        name: 'Kinematics',
        description: null,
        experiment_type: 'vertical_throw',
        configuration: { initialVelocity: 15, gravity: 9.81 },
        created_at: '2026-10-10T12:00:00Z',
        updated_at: '2026-10-10T12:00:00Z',
      },
      {
        id: '2',
        user_id: 'user-abc-123',
        name: 'Critical Angle',
        description: 'Testing static vs kinetic friction',
        experiment_type: 'critical_angle',
        configuration: { staticFriction: 0.6, kineticFriction: 0.4 },
        created_at: '2026-10-10T11:00:00Z',
        updated_at: '2026-10-10T11:00:00Z',
      },
    ];

    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue({
          range: vi.fn().mockResolvedValue({ data: savedList, error: null }),
        }),
      }),
    });

    const exps = await getSavedExperiments();
    expect(exps).toHaveLength(2);
    expect(exps[0].experiment_type).toBe('vertical_throw');
    expect(exps[1].experiment_type).toBe('critical_angle');
  });

  it('retrieves an experiment by id with generic configuration', async () => {
    const singleExp: SavedExperiment = {
      id: 'exp-single-1',
      user_id: 'user-abc-123',
      name: 'Single Incline',
      description: 'Single test',
      experiment_type: 'frictionless_incline',
      configuration: { angle: 25, length: 12 },
      created_at: '2026-10-10T10:00:00Z',
      updated_at: '2026-10-10T10:00:00Z',
    };

    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: singleExp, error: null }),
        }),
      }),
    });

    const exp = await getExperimentById('exp-single-1');
    expect(exp?.id).toBe('exp-single-1');
    expect(exp?.experiment_type).toBe('frictionless_incline');
    expect(exp?.configuration).toEqual({ angle: 25, length: 12 });
  });

  it('updates an existing experiment configuration for any experiment type', async () => {
    const updatedData: SavedExperiment = {
      id: 'exp-dyn-1',
      user_id: 'user-abc-123',
      name: 'Updated Constant Force',
      description: 'Modified mass and force parameters',
      experiment_type: 'constant_force',
      configuration: { mass: 4, appliedForce: 20 },
      created_at: '2026-10-10T10:00:00Z',
      updated_at: '2026-10-10T12:30:00Z',
    };

    mockFrom.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: updatedData, error: null }),
          }),
        }),
      }),
    });

    const result = await updateExperiment('exp-dyn-1', {
      name: 'Updated Constant Force',
      configuration: { mass: 4, appliedForce: 20 },
    });

    expect(result.name).toBe('Updated Constant Force');
    expect(result.configuration).toEqual({ mass: 4, appliedForce: 20 });
  });

  it('deletes an experiment by id', async () => {
    const mockDelete = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: null }),
    });

    mockFrom.mockReturnValue({
      delete: mockDelete,
    });

    await expect(deleteExperiment('exp-dyn-1')).resolves.toBeUndefined();
    expect(mockDelete).toHaveBeenCalled();
  });
});
