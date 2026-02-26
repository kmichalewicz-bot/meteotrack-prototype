import { ValueObject } from '@meteotrack/shared-kernel';

interface AddressProps {
  readonly street?: string;
  readonly city: string;
  readonly postalCode?: string;
  readonly voivodeship?: string;
  readonly powiat?: string;
  readonly gmina?: string;
}

export class Address extends ValueObject<AddressProps> {
  private constructor(props: AddressProps) {
    super(props);
  }

  static create(props: {
    street?: string;
    city: string;
    postalCode?: string;
    voivodeship?: string;
    powiat?: string;
    gmina?: string;
  }): Address {
    if (!props.city || props.city.trim().length === 0) {
      throw new Error('Address city is required');
    }
    return new Address({
      street: props.street?.trim(),
      city: props.city.trim(),
      postalCode: props.postalCode?.trim(),
      voivodeship: props.voivodeship?.trim(),
      powiat: props.powiat?.trim(),
      gmina: props.gmina?.trim(),
    });
  }

  get street(): string | undefined {
    return this.props.street;
  }

  get city(): string {
    return this.props.city;
  }

  get postalCode(): string | undefined {
    return this.props.postalCode;
  }

  get voivodeship(): string | undefined {
    return this.props.voivodeship;
  }

  get powiat(): string | undefined {
    return this.props.powiat;
  }

  get gmina(): string | undefined {
    return this.props.gmina;
  }

  toDisplayString(): string {
    const parts: string[] = [];
    if (this.street) parts.push(this.street);
    if (this.postalCode) {
      parts.push(`${this.postalCode} ${this.city}`);
    } else {
      parts.push(this.city);
    }
    if (this.voivodeship) parts.push(`woj. ${this.voivodeship}`);
    return parts.join(', ');
  }
}
