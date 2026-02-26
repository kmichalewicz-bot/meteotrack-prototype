import type { CompanyData } from '../driven/CompanyDataProvider';

export interface LookupNipQuery {
  readonly nip: string;
}

export interface LookupNip {
  execute(query: LookupNipQuery): Promise<CompanyData>;
}
