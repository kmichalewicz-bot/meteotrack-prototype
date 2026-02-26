import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';
import { validateNipChecksum, isValidNipFormat } from '@meteotrack/shared';

export type BillingType = 'company' | 'individual';

interface Address {
  readonly street: string;
  readonly postalCode: string;
  readonly city: string;
}

interface CompanyBillingProps {
  readonly type: 'company';
  readonly nip: string;
  readonly companyName: string;
  readonly companyAddress: string;
  readonly producerCode: string | null;
}

interface IndividualBillingProps {
  readonly type: 'individual';
  readonly firstName: string;
  readonly lastName: string;
  readonly address: Address;
  readonly producerCode: string | null;
}

export type BillingProfileProps = CompanyBillingProps | IndividualBillingProps;

const POSTAL_CODE_REGEX = /^\d{2}-\d{3}$/;
const PRODUCER_CODE_REGEX = /^\d{9}$/;

export class BillingProfile extends ValueObject<BillingProfileProps> {
  private constructor(props: BillingProfileProps) {
    super(props);
  }

  static createCompany(params: {
    nip: string;
    companyName: string;
    companyAddress: string;
    producerCode?: string | null;
  }): Result<BillingProfile, string> {
    const nip = params.nip.replace(/[\s-]/g, '');

    if (!isValidNipFormat(nip)) {
      return err('NIP musi miec dokladnie 10 cyfr');
    }

    if (!validateNipChecksum(nip)) {
      return err('Nieprawidlowa suma kontrolna NIP');
    }

    if (!params.companyName.trim()) {
      return err('Nazwa firmy jest wymagana');
    }

    if (!params.companyAddress.trim()) {
      return err('Adres firmy jest wymagany');
    }

    if (params.producerCode && !PRODUCER_CODE_REGEX.test(params.producerCode)) {
      return err('Kod producenta musi miec dokladnie 9 cyfr');
    }

    return ok(new BillingProfile({
      type: 'company',
      nip,
      companyName: params.companyName.trim(),
      companyAddress: params.companyAddress.trim(),
      producerCode: params.producerCode?.trim() || null,
    }));
  }

  static createIndividual(params: {
    firstName: string;
    lastName: string;
    address: Address;
    producerCode?: string | null;
  }): Result<BillingProfile, string> {
    if (!params.firstName.trim()) {
      return err('Imie jest wymagane');
    }

    if (!params.lastName.trim()) {
      return err('Nazwisko jest wymagane');
    }

    if (!params.address.street.trim()) {
      return err('Ulica jest wymagana');
    }

    if (!POSTAL_CODE_REGEX.test(params.address.postalCode)) {
      return err('Kod pocztowy musi byc w formacie XX-XXX');
    }

    if (!params.address.city.trim()) {
      return err('Miejscowosc jest wymagana');
    }

    if (params.producerCode && !PRODUCER_CODE_REGEX.test(params.producerCode)) {
      return err('Kod producenta musi miec dokladnie 9 cyfr');
    }

    return ok(new BillingProfile({
      type: 'individual',
      firstName: params.firstName.trim(),
      lastName: params.lastName.trim(),
      address: {
        street: params.address.street.trim(),
        postalCode: params.address.postalCode.trim(),
        city: params.address.city.trim(),
      },
      producerCode: params.producerCode?.trim() || null,
    }));
  }

  static reconstitute(props: BillingProfileProps): BillingProfile {
    return new BillingProfile(props);
  }

  get type(): BillingType { return this.props.type; }
  get producerCode(): string | null { return this.props.producerCode; }

  get nip(): string | undefined {
    return this.props.type === 'company' ? this.props.nip : undefined;
  }

  get companyName(): string | undefined {
    return this.props.type === 'company' ? this.props.companyName : undefined;
  }

  get companyAddress(): string | undefined {
    return this.props.type === 'company' ? this.props.companyAddress : undefined;
  }

  get firstName(): string | undefined {
    return this.props.type === 'individual' ? this.props.firstName : undefined;
  }

  get lastName(): string | undefined {
    return this.props.type === 'individual' ? this.props.lastName : undefined;
  }

  get address(): Address | undefined {
    return this.props.type === 'individual' ? this.props.address : undefined;
  }

  toJSON(): BillingProfileProps {
    return { ...this.props };
  }
}
