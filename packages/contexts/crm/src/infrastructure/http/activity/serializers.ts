import type { Activity } from '../../../domain/entities/Activity';
import type { ActivityDto } from './dtos/ActivityQueryDto';

export function serializeActivity(activity: Activity): ActivityDto {
  return {
    id: activity.id as string,
    type: activity.type,
    subject: activity.subject,
    body: activity.body,
    contactId: activity.contactId as string | null,
    companyId: activity.companyId as string | null,
    dealId: activity.dealId as string | null,
    quoteId: activity.quoteId as string | null,
    callDuration: activity.callDuration,
    callDirection: activity.callDirection,
    createdBy: activity.createdBy as string,
    assignedTo: activity.assignedTo as string | null,
    dueDate: activity.dueDate,
    completedAt: activity.completedAt,
    source: activity.source,
    recordingUrl: activity.recordingUrl,
    transcriptUrl: activity.transcriptUrl,
    sentimentScore: activity.sentimentScore,
    sentimentLabel: activity.sentimentLabel,
    aiCoachingNotes: activity.aiCoachingNotes,
    conversationId: activity.conversationId as string | null,
    channelType: activity.channelType,
    createdAt: activity.createdAt,
    updatedAt: activity.updatedAt,
  };
}
