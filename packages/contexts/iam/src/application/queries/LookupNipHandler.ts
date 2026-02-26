import { Nip } from '../../domain/value-objects/Nip';
import type { CompanyData, CompanyDataProvider } from '../../domain/ports/driven/CompanyDataProvider';
import type { LookupNip, LookupNipQuery } from '../../domain/ports/driving/LookupNip';
import { NipLookupError } from '../../domain/errors/AuthError';

export class LookupNipHandler implements LookupNip {
  constructor(
    private readonly companyDataProvider: CompanyDataProvider,
  ) {}

  async execute(query: LookupNipQuery): Promise<CompanyData> {
    const nip = Nip.create(query.nip);

    const companyData = await this.companyDataProvider.lookupByNip(nip.value);
    if (!companyData) {
      throw new NipLookupError(nip.value, 'Company not found in registry');
    }

    return companyData;
  }
}
