export interface ListContactsRequestDto {
  query?: string;
  status?: string;
  ownerId?: string;
  companyId?: string;
  tags?: string[];
  limit?: number;
  offset?: number;
}

export interface ContactDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  contactRole: string;
  preferredContactMethod: string;
  companyId: string | null;
  notes: string | null;
  tags: string[];
  ownerId: string;
  status: string;
  totalCallsCount: number;
  totalCallDurationSeconds: number;
  averageSentimentScore: number | null;
  lastInteractionAt: any | null;
  lastInteractionType: string | null;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

export interface ListContactsResponseDto {
  contacts: ContactDto[];
  total: number;
}

export interface GetContactRequestDto {
  contactId: string;
}

export type GetContactResponseDto = ContactDto;

export interface DeleteContactRequestDto {
  contactId: string;
}

export interface DeleteContactResponseDto {
  success: boolean;
}
