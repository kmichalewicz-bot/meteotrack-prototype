import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { UserAuth } from '@meteotrack/shared';
import { makeUser, makeFarm, createWrapper } from '@/__tests__/test-utils';

// Mock useAuth before importing hooks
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

import {
  useFarmPermission,
  useStaffPermission,
  usePermission,
  useFarmRole,
  useFarmPermissions,
} from '@/lib/permission-hooks';

beforeEach(() => {
  mockUser.current = null;
  localStorage.clear();
});

// ---------------------------------------------------------------------------
// useFarmPermission
// ---------------------------------------------------------------------------

describe('useFarmPermission', () => {
  it('returns true when owner has farm.field.delete', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'owner' })],
    });

    const { result } = renderHook(() => useFarmPermission('farm.field.delete'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });

  it('returns false when viewer tries farm.field.create', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'viewer' })],
    });

    const { result } = renderHook(() => useFarmPermission('farm.field.create'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(false);
  });

  it('returns true when worker has farm.treatment.create', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'worker' })],
    });

    const { result } = renderHook(() => useFarmPermission('farm.treatment.create'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });

  it('returns false when no farm is active', () => {
    mockUser.current = makeUser({ farm_memberships: [] });

    const { result } = renderHook(() => useFarmPermission('farm.field.read'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(false);
  });

  it('returns false when manager tries farm.settings.update (owner-only)', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'manager' })],
    });

    const { result } = renderHook(() => useFarmPermission('farm.settings.update'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// useStaffPermission
// ---------------------------------------------------------------------------

describe('useStaffPermission', () => {
  it('returns true for admin with admin.full_access', () => {
    mockUser.current = makeUser({
      user_type: 'staff',
      staff_role: 'admin',
    });

    const { result } = renderHook(() => useStaffPermission('admin.full_access'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });

  it('returns true for sales with crm.deal.write', () => {
    mockUser.current = makeUser({
      user_type: 'staff',
      staff_role: 'sales',
    });

    const { result } = renderHook(() => useStaffPermission('crm.deal.write'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });

  it('returns false for sales trying config.forms.write', () => {
    mockUser.current = makeUser({
      user_type: 'staff',
      staff_role: 'sales',
    });

    const { result } = renderHook(() => useStaffPermission('config.forms.write'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(false);
  });

  it('returns false for farmer (non-staff) user', () => {
    mockUser.current = makeUser({
      user_type: 'farmer',
    });

    const { result } = renderHook(() => useStaffPermission('crm.dashboard.read'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(false);
  });

  it('returns true for ops with config.i18n.write', () => {
    mockUser.current = makeUser({
      user_type: 'staff',
      staff_role: 'ops',
    });

    const { result } = renderHook(() => useStaffPermission('config.i18n.write'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// usePermission (auto-detects farm vs staff)
// ---------------------------------------------------------------------------

describe('usePermission', () => {
  it('checks farm permission when permission starts with farm.', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'owner' })],
    });

    const { result } = renderHook(() => usePermission('farm.field.create'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });

  it('checks staff permission when permission starts with crm.', () => {
    mockUser.current = makeUser({
      user_type: 'staff',
      staff_role: 'sales',
    });

    const { result } = renderHook(() => usePermission('crm.contact.write'), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// useFarmRole / useFarmPermissions
// ---------------------------------------------------------------------------

describe('useFarmRole', () => {
  it('returns the farm role of the active farm', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'manager' })],
    });

    const { result } = renderHook(() => useFarmRole(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBe('manager');
  });

  it('returns null when no farm is active', () => {
    mockUser.current = makeUser({ farm_memberships: [] });

    const { result } = renderHook(() => useFarmRole(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toBeNull();
  });
});

describe('useFarmPermissions', () => {
  it('returns all permissions for the active farm role', () => {
    mockUser.current = makeUser({
      farm_memberships: [makeFarm({ role: 'viewer' })],
    });

    const { result } = renderHook(() => useFarmPermissions(), {
      wrapper: createWrapper(mockUser.current),
    });

    expect(result.current).toContain('farm.field.read');
    expect(result.current).toContain('farm.treatment.read');
    expect(result.current).not.toContain('farm.field.create');
  });
});
