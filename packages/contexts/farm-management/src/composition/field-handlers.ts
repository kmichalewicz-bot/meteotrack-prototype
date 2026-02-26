/**
 * Field Command & Query Handlers Factory
 *
 * Factory functions to create handlers with dependencies injected from container.
 */

import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

// Command Handlers
import { CreateFieldHandler } from '../application/commands/CreateFieldHandler';
import { UpdateFieldBoundaryHandler } from '../application/commands/UpdateFieldBoundaryHandler';
import { UpdateFieldDetailsHandler } from '../application/commands/UpdateFieldDetailsHandler';
import { DeleteFieldHandler } from '../application/commands/DeleteFieldHandler';

// Query Handlers
import { ListFieldsByFarmHandler } from '../application/queries/ListFieldsByFarmHandler';
import { GetFieldDetailHandler } from '../application/queries/GetFieldDetailHandler';

import type { FieldRepository } from '../domain/ports/driven/FieldRepository';
import type { FarmRepository } from '../domain/ports/driven/FarmRepository';
import type { BoundaryRevisionRepository } from '../domain/ports/driven/BoundaryRevisionRepository';
import type { CropRotationRepository } from '../domain/ports/driven/CropRotationRepository';
import type { CadastralParcelRepository } from '../domain/ports/driven/CadastralParcelRepository';
import type { EventPublisherPort } from '../domain/ports/driven/EventPublisherPort';

/**
 * Field Handlers Factory
 *
 * Creates handler instances with dependencies resolved from the container.
 */
export class FieldHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  // Command Handlers

  createFieldHandler(): CreateFieldHandler {
    return new CreateFieldHandler(
      this.container.resolve<FieldRepository>(TOKENS.FieldRepository),
      this.container.resolve<FarmRepository>(TOKENS.FarmRepository),
      this.container.resolve<EventPublisherPort>(TOKENS.EventPublisher),
    );
  }

  updateFieldBoundaryHandler(): UpdateFieldBoundaryHandler {
    return new UpdateFieldBoundaryHandler(
      this.container.resolve<FieldRepository>(TOKENS.FieldRepository),
      this.container.resolve<BoundaryRevisionRepository>(TOKENS.BoundaryRevisionRepository),
      this.container.resolve<EventPublisherPort>(TOKENS.EventPublisher),
    );
  }

  updateFieldDetailsHandler(): UpdateFieldDetailsHandler {
    return new UpdateFieldDetailsHandler(
      this.container.resolve<FieldRepository>(TOKENS.FieldRepository),
      this.container.resolve<EventPublisherPort>(TOKENS.EventPublisher),
    );
  }

  deleteFieldHandler(): DeleteFieldHandler {
    return new DeleteFieldHandler(
      this.container.resolve<FieldRepository>(TOKENS.FieldRepository),
      this.container.resolve<FarmRepository>(TOKENS.FarmRepository),
      this.container.resolve<EventPublisherPort>(TOKENS.EventPublisher),
    );
  }

  // Query Handlers

  listFieldsByFarmHandler(): ListFieldsByFarmHandler {
    return new ListFieldsByFarmHandler(
      this.container.resolve<FieldRepository>(TOKENS.FieldRepository),
    );
  }

  getFieldDetailHandler(): GetFieldDetailHandler {
    return new GetFieldDetailHandler(
      this.container.resolve<FieldRepository>(TOKENS.FieldRepository),
      this.container.resolve<CropRotationRepository>(TOKENS.CropRotationRepository),
      this.container.resolve<BoundaryRevisionRepository>(TOKENS.BoundaryRevisionRepository),
      this.container.resolve<CadastralParcelRepository>(TOKENS.CadastralParcelRepository),
    );
  }
}
