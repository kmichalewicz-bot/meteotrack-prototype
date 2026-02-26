'use client';

import type { ReactNode } from 'react';
import type { Permission, FarmPermission, StaffPermission } from '@meteotrack/shared';
import { useFarmPermission, useStaffPermission } from '@/lib/permission-hooks';

interface PermissionGateProps {
  /** The permission required to render children. */
  permission: Permission;
  /** Optional fallback content to show when permission is denied. */
  fallback?: ReactNode;
  /** Content to render when permission is granted. */
  children: ReactNode;
}

/**
 * Conditionally renders children based on user permissions.
 *
 * Farm permissions (starting with "farm.") are checked against the active farm context.
 * Staff permissions (starting with "crm.", "config.", "staff.", "admin.") are checked against staff role.
 *
 * @example
 * ```tsx
 * <PermissionGate permission="farm.field.create">
 *   <CreateFieldButton />
 * </PermissionGate>
 *
 * <PermissionGate permission="farm.field.delete" fallback={<DisabledButton />}>
 *   <DeleteFieldButton />
 * </PermissionGate>
 * ```
 */
export function PermissionGate({
  permission,
  fallback = null,
  children,
}: PermissionGateProps) {
  const isFarmPermission = permission.startsWith('farm.');
  const farmGranted = useFarmPermission(
    isFarmPermission ? (permission as FarmPermission) : ('farm.field.read' as FarmPermission),
  );
  const staffGranted = useStaffPermission(
    !isFarmPermission ? (permission as StaffPermission) : ('crm.dashboard.read' as StaffPermission),
  );

  const granted = isFarmPermission ? farmGranted : staffGranted;

  if (!granted) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
