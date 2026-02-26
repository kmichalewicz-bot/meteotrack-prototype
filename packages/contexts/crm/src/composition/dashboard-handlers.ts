import type { DependencyContainer } from 'tsyringe';
import type { Firestore } from 'firebase-admin/firestore';
import { TOKENS } from './tokens';

import { GetDashboardHandler } from '../application/queries/GetDashboardHandler';

export class DashboardHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  getDashboardHandler(): GetDashboardHandler {
    // Dashboard handler needs direct Firestore access for aggregations
    const db = this.container.resolve<Firestore>(TOKENS.Database);
    return new GetDashboardHandler(db);
  }
}
