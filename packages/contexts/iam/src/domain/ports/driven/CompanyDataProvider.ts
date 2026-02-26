export interface CompanyData {
  readonly nip: string;
  readonly name: string;
  readonly shortName?: string;
  readonly address: {
    readonly street: string;
    readonly city: string;
    readonly postalCode: string;
    readonly province: string;
  };
  readonly regon?: string;
  readonly krs?: string;
  readonly startDate?: string;
  readonly type: string;
  readonly status: 'active' | 'inactive';
}

export interface CompanyDataProvider {
  lookupByNip(nip: string): Promise<CompanyData | null>;
}
