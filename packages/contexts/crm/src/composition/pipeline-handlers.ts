import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

import { CreatePipelineHandler } from '../application/commands/CreatePipelineHandler';
import { UpdatePipelineHandler } from '../application/commands/UpdatePipelineHandler';
import { GetPipelineHandler } from '../application/queries/GetPipelineHandler';
import { ListPipelinesHandler } from '../application/queries/ListPipelinesHandler';

import type { PipelineRepository } from '../domain/ports/driven';

export class PipelineHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  createPipelineHandler(): CreatePipelineHandler {
    return new CreatePipelineHandler(
      this.container.resolve<PipelineRepository>(TOKENS.PipelineRepository),
    );
  }

  updatePipelineHandler(): UpdatePipelineHandler {
    return new UpdatePipelineHandler(
      this.container.resolve<PipelineRepository>(TOKENS.PipelineRepository),
    );
  }

  getPipelineHandler(): GetPipelineHandler {
    return new GetPipelineHandler(
      this.container.resolve<PipelineRepository>(TOKENS.PipelineRepository),
    );
  }

  listPipelinesHandler(): ListPipelinesHandler {
    return new ListPipelinesHandler(
      this.container.resolve<PipelineRepository>(TOKENS.PipelineRepository),
    );
  }
}
