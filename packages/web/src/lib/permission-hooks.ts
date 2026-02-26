import { useMemo } from 'react';
import { useAuth } from './auth-context';
import { useFarmContext } from './farm-context';
import type { FarmPermission, StaffPermission, Permission, FarmRole } from '@meteotrack/shared';
import { hasFarmPermission, hasStaffPermission } from '@meteotrack/shared';

/**
 * Check if the current user has a specific farm permission on the active farm.
 */
export function useFarmPermission(permission: FarmPermission): boolean {
  const { farmRole } = useFarmContext();
  return useMemo(
    () => (farmRole ? hasFarmPermission(farmRole, permission) : false),
    [farmRole, permission],
  );
}

/**
 * Check if the current user (staff) has a specific staff permission.
 */
export function useStaffPermission(permission: StaffPermission): boolean {
  const { user } = useAuth();
  return useMemo(() => {
    if (!user || user.user_type !== 'staff' || !user.staff_role) return false;
    return hasStaffPermission(user.staff_role, permission);
  }, [user, permission]);
}

/**
 * Check any permission (farm or staff). Farm permissions are checked
 * against the active farm context.
 */
export function usePermission(permission: Permission): boolean {
  const { farmRole } = useFarmContext();
  const { user } = useAuth();

  return useMemo(() => {
    // Try farm permission first
    if (permission.startsWith('farm.') && farmRole) {
      return hasFarmPermission(farmRole, permission as FarmPermission);
    }
    // Try staff permission
    if (user?.user_type === 'staff' && user.staff_role) {
      return hasStaffPermission(user.staff_role, permission as StaffPermission);
    }
    return false;
  }, [permission, farmRole, user]);
}

/**
 * Get the current user's farm role on the active farm.
 */
export function useFarmRole(): FarmRole | null {
  const { farmRole } = useFarmContext();
  return farmRole;
}

/**
 * Get all farm permissions for the active farm.
 */
export function useFarmPermissions(): readonly FarmPermission[] {
  const { farmPermissions } = useFarmContext();
  return farmPermissions;
}
