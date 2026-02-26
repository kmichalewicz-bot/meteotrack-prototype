import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';
import type { TemplateRepository } from '../domain/ports/driven';
import { CreateTemplateHandler } from '../application/commands/CreateTemplateHandler';
import { ListTemplatesHandler } from '../application/queries/ListTemplatesHandler';

export class TemplateHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  createTemplateHandler(): CreateTemplateHandler {
    return new CreateTemplateHandler(
      this.container.resolve<TemplateRepository>(TOKENS.TemplateRepository),
    );
  }

  listTemplatesHandler(): ListTemplatesHandler {
    return new ListTemplatesHandler(
      this.container.resolve<TemplateRepository>(TOKENS.TemplateRepository),
    );
  }
}
