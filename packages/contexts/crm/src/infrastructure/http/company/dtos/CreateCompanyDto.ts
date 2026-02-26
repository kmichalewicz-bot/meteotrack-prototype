import type { AddressProps } from '../../../../domain/entities/Company';

export interface CreateCompanyRequestDto {
  name: string;
  nip?: string | null;
  legalEntityType: string;
  address: AddressProps;
  totalHectares?: number | null;
  mainCrops?: string[];
  farmCount?: number;
  website?: string | null;
  notes?: string | null;
  tags?: string[];
  meteotrackAccountId?: string | null;
}

export interface CreateCompanyResponseDto {
  companyId: string;
}
