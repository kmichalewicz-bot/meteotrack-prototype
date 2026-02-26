import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import type { UserAuth } from '@meteotrack/shared';
import { FarmProvider } from '@/lib/farm-context';

/**
 * Minimal UserAuth factory for tests. Override any field as needed.
 */
export function makeUser(overrides: Partial<UserAuth> = {}): UserAuth {
  return {
    uid: 'test-user-1',
    email: 'test@example.com',
    phone_verified: false,
    verification_level: 'basic',
    user_type: 'farmer',
    display_name: 'Test User',
    auth_method: 'magic_link',
    account_status: 'active',
    mfa_enabled: false,
    trusted_devices: [],
    farm_memberships: [],
    created_at: { seconds: 0, nanoseconds: 0 } as unknown as UserAuth['created_at'],
    updated_at: { seconds: 0, nanoseconds: 0 } as unknown as UserAuth['updated_at'],
    last_login_at: { seconds: 0, nanoseconds: 0 } as unknown as UserAuth['last_login_at'],
    ...overrides,
  } as UserAuth;
}

/**
 * Minimal FarmMembership factory for tests.
 */
export function makeFarm(overrides: Partial<UserAuth['farm_memberships'][number]> = {}) {
  return {
    farm_id: 'farm-1',
    farm_name: 'Test Farm',
    role: 'owner' as const,
    permissions: [],
    joined_at: { seconds: 0, nanoseconds: 0 } as unknown as UserAuth['farm_memberships'][number]['joined_at'],
    is_active: true,
    ...overrides,
  };
}

/**
 * Wrapper that provides FarmProvider with a mocked useAuth user.
 *
 * The `@/lib/auth-context` module must be mocked via vi.mock() in each
 * test file BEFORE importing this util. See test files for usage.
 */
export function createWrapper() {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <FarmProvider>{children}</FarmProvider>;
  };
}

/**
 * Custom render that wraps component in FarmProvider.
 *
 * Requires `@/lib/auth-context` to be mocked in the test file.
 */
export function renderWithFarm(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'> & { user?: UserAuth | null },
) {
  const Wrapper = createWrapper();
  return render(ui, { wrapper: Wrapper, ...options });
}
