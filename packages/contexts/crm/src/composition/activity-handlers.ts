import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

import { CreateActivityHandler } from '../application/commands/CreateActivityHandler';
import { RecordCallActivityHandler } from '../application/commands/RecordCallActivityHandler';
import { UpdateActivityTranscriptHandler } from '../application/commands/UpdateActivityTranscriptHandler';
import { UpdateActivitySentimentHandler } from '../application/commands/UpdateActivitySentimentHandler';
import { ListActivitiesHandler } from '../application/queries/ListActivitiesHandler';
import { GetSalesAnalyticsHandler } from '../application/queries/GetSalesAnalyticsHandler';

import type { ActivityRepository, ContactRepository } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

export class ActivityHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  createActivityHandler(): CreateActivityHandler {
    return new CreateActivityHandler(
      this.container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
    );
  }

  recordCallActivityHandler(): RecordCallActivityHandler {
    return new RecordCallActivityHandler(
      this.container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateActivityTranscriptHandler(): UpdateActivityTranscriptHandler {
    return new UpdateActivityTranscriptHandler(
      this.container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateActivitySentimentHandler(): UpdateActivitySentimentHandler {
    return new UpdateActivitySentimentHandler(
      this.container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
      this.container.resolve<ContactRepository>(TOKENS.ContactRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  listActivitiesHandler(): ListActivitiesHandler {
    return new ListActivitiesHandler(
      this.container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
    );
  }

  getSalesAnalyticsHandler(): GetSalesAnalyticsHandler {
    return new GetSalesAnalyticsHandler(
      this.container.resolve<ActivityRepository>(TOKENS.ActivityRepository),
    );
  }
}
