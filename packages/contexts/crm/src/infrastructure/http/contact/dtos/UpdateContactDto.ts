export interface UpdateContactRequestDto {
  contactId: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  contactRole?: string;
  preferredContactMethod?: string;
  notes?: string | null;
}

export interface UpdateContactResponseDto {
  success: boolean;
}
