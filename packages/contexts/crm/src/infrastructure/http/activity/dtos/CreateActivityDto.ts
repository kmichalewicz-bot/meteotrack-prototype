export interface CreateActivityRequestDto {
  type: 'call' | 'email' | 'meeting' | 'visit' | 'note' | 'task' | 'system';
  subject: string;
  body: string;
  contactId?: string | null;
  companyId?: string | null;
  dealId?: string | null;
  quoteId?: string | null;
  callDuration?: number | null;
  callDirection?: 'inbound' | 'outbound' | null;
  assignedTo?: string | null;
  dueDate?: any | null;
  source?: 'manual' | 'system' | 'automation';
}

export interface CreateActivityResponseDto {
  activityId: string;
}
