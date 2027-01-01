import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  saveExperiment,
  getSavedExperiments,
  getExperimentById,
  deleteExperiment,
  type SavedExperiment,
} from '../../src/lib/experiments';
import { signIn, signOut } from '../../src/lib/auth';

type InsertPayload = {
  user_id: string;
  name: string;
  description: string | null;
  experiment_type: string;
  configuration: Record<string, unknown>;
};

vi.mock('../../src/lib/supabase', () => {
  let currentUser: { id: string; email: string } | null = null;
  const db: { experiments: SavedExperiment[] } = { experiments: [] };

  const mockAuth = {
    getUser: vi.fn(async () => ({
      data: { user: currentUser },
      error: null,
    })),
    signInWithPassword: vi.fn(async ({ email }) => {
      currentUser = {
        id: email === 'accountA@vertex.lab' ? 'user-uuid-aaa' : 'user-uuid-bbb',
        email,
      };
      return { data: { user: currentUser }, error: null };
    }),
    signOut: vi.fn(async () => {
      currentUser = null;
      return { error: null };
    }),
  };

  const mockFrom = vi.fn((table: string) => {
    if (table === 'profiles') {
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn(async () => ({
              data: currentUser ? { id: currentUser.id } : null,
              error: null,
            })),
          }),
        }),
        upsert: vi.fn(async () => ({ error: null })),
      };
    }

    if (table === 'experiments') {
      return {
        insert: vi.fn((payload: InsertPayload) => ({
          select: vi.fn().mockReturnValue({
            single: vi.fn(async () => {
              if (!currentUser) throw new Error('Not authenticated');
              if (payload.user_id !== currentUser.id) {
                throw new Error('RLS check violation: cannot insert for another user');
              }
              const created: SavedExperiment = {
                id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                user_id: payload.user_id,
                name: payload.name,
                description: payload.description,
                experiment_type: payload.experiment_type,
                configuration: payload.configuration,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              };
              db.experiments.push(created);
              return { data: created, error: null };
            }),
          }),
        })),
        select: vi.fn(() => ({
          order: vi.fn(() => ({
            range: vi.fn(async () => {
              // Emulate Supabase RLS: auth.uid() = user_id
              const visible = currentUser
                ? db.experiments.filter((exp) => exp.user_id === currentUser?.id)
                : [];
              return { data: visible, error: null };
            }),
          })),
          eq: vi.fn((col: string, val: string) => ({
            single: vi.fn(async () => {
              const item = db.experiments.find(
                (exp) => exp[col as keyof SavedExperiment] === val
              );
              // RLS prevents viewing another user's row
              if (!item || (currentUser && item.user_id !== currentUser.id)) {
                return { data: null, error: new Error('Row not found or access denied') };
              }
              return { data: item, error: null };
            }),
          })),
        })),
        delete: vi.fn(() => ({
          eq: vi.fn(async (col: string, val: string) => {
            const index = db.experiments.findIndex(
              (exp) => exp[col as keyof SavedExperiment] === val
            );
            if (index === -1) return { error: null };
            // RLS check
            if (currentUser && db.experiments[index].user_id !== currentUser.id) {
              return { error: new Error('RLS check violation: cannot delete other user data') };
            }
            db.experiments.splice(index, 1);
            return { error: null };
          }),
        })),
      };
    }

    return {};
  });

  return {
    ensureSupabaseConfigured: vi.fn(),
    supabase: {
      auth: mockAuth,
      from: mockFrom,
    },
    _internalDb: db,
  };
});

describe('Two-Account Flow and Data Segregation (M4 Task 4)', () => {
  beforeEach(async () => {
    await signOut();
  });

  it('guarantees Account A and Account B data isolation across login, save, logout, reload', async () => {
    // 1. Account A signs in
    await signIn('accountA@vertex.lab', 'Password123!');

    // 2. Account A saves an experiment (kinematics: angled_projectile)
    const expA = await saveExperiment(
      'Account A Launch Study',
      'Testing 45 deg angle',
      'angled_projectile',
      { initialVelocity: 25, launchAngle: 45, gravity: 9.81, initialHeight: 0 }
    );
    expect(expA.id).toBeDefined();
    expect(expA.user_id).toBe('user-uuid-aaa');

    // 3. Account A logs out
    await signOut();

    // 4. Account B signs in
    await signIn('accountB@vertex.lab', 'Password456!');

    // 5. Account B queries saved experiments -> MUST NOT see Account A's experiment
    const expsForB = await getSavedExperiments();
    expect(expsForB.some((e) => e.id === expA.id)).toBe(false);
    expect(expsForB).toHaveLength(0);

    // 6. Account B attempts to read Account A's experiment directly -> Rejected
    await expect(getExperimentById(expA.id)).rejects.toThrow();

    // 7. Account B saves their own experiment (dynamics: falling_object)
    const expB = await saveExperiment(
      'Account B Free Fall',
      'Drop test',
      'falling_object',
      { mass: 10, initialHeight: 50, gravity: 9.81 }
    );
    expect(expB.user_id).toBe('user-uuid-bbb');

    // Account B sees only their own experiment
    const expsAfterBSaved = await getSavedExperiments();
    expect(expsAfterBSaved).toHaveLength(1);
    expect(expsAfterBSaved[0].name).toBe('Account B Free Fall');

    // 8. Account B attempts to delete Account A's experiment -> Rejected
    await expect(deleteExperiment(expA.id)).rejects.toThrow(/RLS check violation/);

    // 9. Account B logs out
    await signOut();

    // 10. Account A logs back in and reloads their experiment
    await signIn('accountA@vertex.lab', 'Password123!');
    const expsForA = await getSavedExperiments();
    expect(expsForA).toHaveLength(1);
    expect(expsForA[0].id).toBe(expA.id);
    expect(expsForA[0].name).toBe('Account A Launch Study');
    expect(expsForA[0].configuration).toEqual({
      initialVelocity: 25,
      launchAngle: 45,
      gravity: 9.81,
      initialHeight: 0,
    });
  });
});
