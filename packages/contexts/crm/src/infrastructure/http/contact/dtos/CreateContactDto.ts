export interface CreateContactRequestDto {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  contactRole: string;
  preferredContactMethod: string;
  companyId?: string | null;
  notes?: string | null;
  tags?: string[];
}

export interface CreateContactResponseDto {
  contactId: string;
}
