import type { TemplateRepository } from '../../domain/ports/driven';
import type { Channel } from '../../domain/value-objects';

export interface ListTemplatesQuery {
  channel?: Channel | null;
  activeOnly?: boolean;
}

export interface TemplateQueryDto {
  id: string;
  name: string;
  channel: string;
  body: string;
  variables: string[];
  category: string;
  isActive: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ListTemplatesResult {
  templates: TemplateQueryDto[];
}

export class ListTemplatesHandler {
  constructor(private readonly templateRepo: TemplateRepository) {}

  async execute(query: ListTemplatesQuery): Promise<ListTemplatesResult> {
    const templates = await this.templateRepo.listByChannel(
      query.channel ?? null,
      query.activeOnly !== false,
    );

    return {
      templates: templates.map((t) => ({
        id: t.id as string,
        name: t.name,
        channel: t.channel,
        body: t.body,
        variables: t.variables,
        category: t.category,
        isActive: t.isActive,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
    };
  }
}
