import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { UserAuth, FarmPermission } from '@meteotrack/shared';
import { makeUser, makeFarm } from '@/__tests__/test-utils';
import { FarmProvider } from '@/lib/farm-context';

// Mock useAuth before importing PermissionGate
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

import { PermissionGate } from '@/components/PermissionGate';

beforeEach(() => {
  mockUser.current = null;
  localStorage.clear();
});

function renderGate(
  permission: string,
  user: UserAuth,
  options?: { fallback?: React.ReactNode },
) {
  mockUser.current = user;
  return render(
    <FarmProvider>
      <PermissionGate permission={permission as FarmPermission} fallback={options?.fallback}>
        <div data-testid="protected">Protected Content</div>
      </PermissionGate>
    </FarmProvider>,
  );
}

describe('PermissionGate', () => {
  it('renders children when user has farm permission', () => {
    renderGate('farm.field.create', makeUser({
      farm_memberships: [makeFarm({ role: 'owner' })],
    }));

    expect(screen.getByTestId('protected')).toBeInTheDocument();
  });

  it('hides children when user lacks farm permission', () => {
    renderGate('farm.field.create', makeUser({
      farm_memberships: [makeFarm({ role: 'viewer' })],
    }));

    expect(screen.queryByTestId('protected')).not.toBeInTheDocument();
  });

  it('renders fallback when user lacks permission', () => {
    renderGate(
      'farm.field.delete',
      makeUser({
        farm_memberships: [makeFarm({ role: 'viewer' })],
      }),
      { fallback: <div data-testid="fallback">No Access</div> },
    );

    expect(screen.queryByTestId('protected')).not.toBeInTheDocument();
    expect(screen.getByTestId('fallback')).toBeInTheDocument();
  });

  it('renders children for staff permission when user is admin', () => {
    renderGate('crm.dashboard.read', makeUser({
      user_type: 'staff',
      staff_role: 'admin',
    }));

    expect(screen.getByTestId('protected')).toBeInTheDocument();
  });

  it('hides children for staff permission when support lacks write access', () => {
    renderGate('crm.contact.write', makeUser({
      user_type: 'staff',
      staff_role: 'support',
    }));

    expect(screen.queryByTestId('protected')).not.toBeInTheDocument();
  });
});
