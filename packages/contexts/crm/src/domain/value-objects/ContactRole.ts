import { ValueObject } from '@meteotrack/shared-kernel';

export type ContactRoleType = 'decision_maker' | 'technical' | 'billing' | 'other';

const VALID_ROLES: ReadonlySet<ContactRoleType> = new Set([
  'decision_maker',
  'technical',
  'billing',
  'other',
]);

interface ContactRoleProps {
  readonly value: ContactRoleType;
}

export class ContactRole extends ValueObject<ContactRoleProps> {
  private constructor(props: ContactRoleProps) {
    super(props);
  }

  static create(role: ContactRoleType): ContactRole {
    if (!VALID_ROLES.has(role)) {
      throw new Error(`Invalid contact role: ${role}`);
    }
    return new ContactRole({ value: role });
  }

  get value(): ContactRoleType {
    return this.props.value;
  }

  isDecisionMaker(): boolean {
    return this.props.value === 'decision_maker';
  }

  isBilling(): boolean {
    return this.props.value === 'billing';
  }

  isTechnical(): boolean {
    return this.props.value === 'technical';
  }
}
