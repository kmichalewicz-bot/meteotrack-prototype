// Request DTOs
export interface ListActivitiesRequestDto {
  contactId?: string;
  companyId?: string;
  dealId?: string;
}

// Response DTOs
export interface ActivityDto {
  readonly id: string;
  readonly type: string;
  readonly subject: string;
  readonly body: string;
  readonly contactId: string | null;
  readonly companyId: string | null;
  readonly dealId: string | null;
  readonly quoteId: string | null;
  readonly callDuration: number | null;
  readonly callDirection: 'inbound' | 'outbound' | null;
  readonly createdBy: string;
  readonly assignedTo: string | null;
  readonly dueDate: any | null;
  readonly completedAt: any | null;
  readonly source: 'manual' | 'system' | 'automation';
  readonly recordingUrl: string | null;
  readonly transcriptUrl: string | null;
  readonly sentimentScore: number | null;
  readonly sentimentLabel: string | null;
  readonly aiCoachingNotes: string | null;
  readonly conversationId: string | null;
  readonly channelType: string | null;
  readonly createdAt: any;
  readonly updatedAt: any;
}

export interface ListActivitiesResponseDto {
  activities: ActivityDto[];
}
