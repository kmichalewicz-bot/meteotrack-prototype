import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { UserAuth } from '@meteotrack/shared';
import { makeUser, makeFarm, createWrapper } from '@/__tests__/test-utils';

// Mock useAuth before importing farm-context
const mockUser = { current: null as UserAuth | null };

vi.mock('@/lib/auth-context', () => ({
  useAuth: () => ({
    user: mockUser.current,
    firebaseUser: null,
    isAuthenticated: !!mockUser.current,
    isLoading: false,
    logout: async () => {},
    loginDevMode: () => {},
  }),
}));

// Import after mock setup
import { useFarmContext } from '@/lib/farm-context';

beforeEach(() => {
  mockUser.current = null;
  localStorage.clear();
});

describe('FarmProvider', () => {
  it('returns null state when user has no farms', () => {
    mockUser.current = makeUser({ farm_memberships: [] });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current.activeFarm).toBeNull();
    expect(result.current.farmRole).toBeNull();
    expect(result.current.farmPermissions).toEqual([]);
    expect(result.current.farms).toEqual([]);
  });

  it('auto-selects the first farm when user has one farm', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ farm_id: 'farm-1', role: 'owner' })],
    });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current.activeFarm?.farm_id).toBe('farm-1');
    expect(result.current.farmRole).toBe('owner');
    expect(result.current.farms).toHaveLength(1);
  });

  it('allows switching between multiple farms', () => {
    mockUser.current = makeUser({
      farm_memberships: [
        makeFarm({ farm_id: 'farm-1', farm_name: 'Farm A', role: 'owner' }),
        makeFarm({ farm_id: 'farm-2', farm_name: 'Farm B', role: 'viewer' }),
      ],
    });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    // Defaults to first farm
    expect(result.current.activeFarm?.farm_id).toBe('farm-1');
    expect(result.current.farmRole).toBe('owner');

    // Switch to farm-2
    act(() => {
      result.current.switchFarm('farm-2');
    });

    expect(result.current.activeFarm?.farm_id).toBe('farm-2');
    expect(result.current.farmRole).toBe('viewer');
  });

  it('persists active farm to localStorage', () => {
    mockUser.current = makeUser({
      farm_memberships: [
        makeFarm({ farm_id: 'farm-1', role: 'owner' }),
        makeFarm({ farm_id: 'farm-2', role: 'manager' }),
      ],
    });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    act(() => {
      result.current.switchFarm('farm-2');
    });

    expect(localStorage.getItem('meteotrack_active_farm')).toBe('farm-2');
  });

  it('restores active farm from localStorage', () => {
    localStorage.setItem('meteotrack_active_farm', 'farm-2');

    mockUser.current = makeUser({
      farm_memberships: [
        makeFarm({ farm_id: 'farm-1', role: 'owner' }),
        makeFarm({ farm_id: 'farm-2', role: 'manager' }),
      ],
    });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current.activeFarm?.farm_id).toBe('farm-2');
    expect(result.current.farmRole).toBe('manager');
  });

  it('filters out inactive farm memberships', () => {
    mockUser.current = makeUser({
      farm_memberships: [
        makeFarm({ farm_id: 'farm-1', role: 'owner', is_active: true }),
        makeFarm({ farm_id: 'farm-2', role: 'viewer', is_active: false }),
      ],
    });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current.farms).toHaveLength(1);
    expect(result.current.farms[0].farm_id).toBe('farm-1');
  });

  it('computes permissions from role — owner has full, viewer has read-only', () => {
    // Owner
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ farm_id: 'farm-1', role: 'owner' })],
    });

    const { result: ownerResult } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(ownerResult.current.farmPermissions).toContain('farm.field.delete');
    expect(ownerResult.current.farmPermissions).toContain('farm.settings.update');

    // Viewer
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ farm_id: 'farm-1', role: 'viewer' })],
    });

    const { result: viewerResult } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(viewerResult.current.farmPermissions).toContain('farm.field.read');
    expect(viewerResult.current.farmPermissions).not.toContain('farm.field.create');
    expect(viewerResult.current.farmPermissions).not.toContain('farm.settings.update');
  });

  it('ignores switchFarm for non-existent farm', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ farm_id: 'farm-1', role: 'owner' })],
    });

    const { result } = renderHook(() => useFarmContext(), {
      wrapper: createWrapper(mockUser.current),
    });

    act(() => {
      result.current.switchFarm('non-existent');
    });

    // Should remain on farm-1
    expect(result.current.activeFarm?.farm_id).toBe('farm-1');
  });
});
