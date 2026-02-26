import { ValueObject } from '@meteotrack/shared-kernel';
import type { Timestamp } from '@meteotrack/shared-kernel';
import type { FarmPermission } from '@meteotrack/shared';
import { getFarmPermissions, hasFarmPermission } from '@meteotrack/shared';

export type FarmRole = 'owner' | 'manager' | 'worker' | 'viewer';

interface FarmMembershipProps {
  readonly farmId: string;
  readonly farmName: string;
  readonly accountId?: string;
  readonly role: FarmRole;
  readonly joinedAt: Timestamp;
  readonly invitedBy?: string;
  readonly isActive: boolean;
}

export class FarmMembership extends ValueObject<FarmMembershipProps> {
  private constructor(props: FarmMembershipProps) {
    super(props);
  }

  static create(props: FarmMembershipProps): FarmMembership {
    return new FarmMembership(props);
  }

  get farmId(): string {
    return this.props.farmId;
  }

  get farmName(): string {
    return this.props.farmName;
  }

  get accountId(): string | undefined {
    return this.props.accountId;
  }

  get role(): FarmRole {
    return this.props.role;
  }

  get joinedAt(): Timestamp {
    return this.props.joinedAt;
  }

  get invitedBy(): string | undefined {
    return this.props.invitedBy;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  /** Get all permissions granted by this membership's role. */
  get permissions(): readonly FarmPermission[] {
    return getFarmPermissions(this.props.role);
  }

  /** Check if this membership's role grants a specific permission. */
  hasPermission(permission: FarmPermission): boolean {
    return hasFarmPermission(this.props.role, permission);
  }

  deactivate(): FarmMembership {
    return FarmMembership.create({ ...this.props, isActive: false });
  }

  toPlain(): FarmMembershipProps {
    return { ...this.props };
  }
}
