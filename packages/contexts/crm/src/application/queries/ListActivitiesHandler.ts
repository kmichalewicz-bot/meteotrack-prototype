import { HttpsError } from 'firebase-functions/v2/https';
import { createContactId, createCompanyId, createDealId } from '@meteotrack/shared-kernel';
import type { Activity } from '../../domain/entities/Activity';
import type { ActivityRepository } from '../../domain/ports/driven';

export interface ListActivitiesQuery {
  contactId?: string;
  companyId?: string;
  dealId?: string;
}

export interface ListActivitiesResult {
  activities: ReadonlyArray<Activity>;
}

export class ListActivitiesHandler {
  constructor(private readonly activityRepo: ActivityRepository) {}

  async execute(query: ListActivitiesQuery): Promise<ListActivitiesResult> {
    let activities: ReadonlyArray<Activity>;

    if (query.contactId) {
      activities = await this.activityRepo.listByContact(
        createContactId(query.contactId),
        50,
      );
    } else if (query.companyId) {
      activities = await this.activityRepo.listByCompany(
        createCompanyId(query.companyId),
        50,
      );
    } else if (query.dealId) {
      activities = await this.activityRepo.listByDeal(createDealId(query.dealId), 50);
    } else {
      throw new HttpsError(
        'invalid-argument',
        'At least one of contactId, companyId, or dealId is required',
      );
    }

    return { activities };
  }
}
