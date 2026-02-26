export interface CreateLeadRequestDto {
  phoneNumber: string;
  firstName?: string | null;
  lastName?: string | null;
  regionId?: string | null;
  estimatedHectares?: number | null;
  estimatedCropTypes?: string[];
  source: string;
  assignedTo?: string | null;
  campaignId?: string | null;
  notes?: string | null;
  tags?: string[];
}

export interface CreateLeadResponseDto {
  leadId: string;
}

export interface UpdateLeadRequestDto {
  leadId: string;
  firstName?: string | null;
  lastName?: string | null;
  regionId?: string | null;
  estimatedHectares?: number | null;
  estimatedCropTypes?: string[];
  notes?: string | null;
}

export interface QualifyLeadRequestDto {
  leadId: string;
}

export interface RejectLeadRequestDto {
  leadId: string;
  reason: string;
}

export interface ConvertLeadRequestDto {
  leadId: string;
  contactRole: string;
  preferredContactMethod: string;
  email?: string | null;
  companyName: string;
  legalEntityType: string;
  address: {
    street?: string | null;
    city: string;
    postalCode?: string | null;
    voivodeship?: string | null;
    powiat?: string | null;
    gmina?: string | null;
  };
  totalHectares?: number | null;
  mainCrops?: string[];
  nip?: string | null;
}

export interface ConvertLeadResponseDto {
  contactId: string;
  companyId: string;
}
