import type { AddressProps } from '../../../../domain/entities/Company';

export interface UpdateCompanyRequestDto {
  companyId: string;
  name?: string;
  nip?: string | null;
  legalEntityType?: string;
  address?: AddressProps;
  totalHectares?: number | null;
  mainCrops?: string[];
  farmCount?: number;
  website?: string | null;
  notes?: string | null;
  meteotrackAccountId?: string | null;
}

export interface UpdateCompanyResponseDto {
  success: boolean;
}
