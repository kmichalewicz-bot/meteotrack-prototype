import { createTemplateId } from '@meteotrack/shared-kernel';
import type { TemplateId } from '@meteotrack/shared-kernel';
import { Template } from '../../domain/entities/Template';
import type { TemplateRepository } from '../../domain/ports/driven';
import type { Channel, TemplateCategory } from '../../domain/value-objects';

export interface CreateTemplateCommand {
  name: string;
  channel: Channel;
  body: string;
  variables?: string[];
  category?: TemplateCategory;
}

export interface CreateTemplateResult {
  templateId: TemplateId;
}

export class CreateTemplateHandler {
  constructor(private readonly templateRepo: TemplateRepository) {}

  async execute(cmd: CreateTemplateCommand): Promise<CreateTemplateResult> {
    const templateId = createTemplateId(crypto.randomUUID());

    const template = Template.create({
      id: templateId,
      name: cmd.name,
      channel: cmd.channel,
      body: cmd.body,
      variables: cmd.variables,
      category: cmd.category,
    });

    await this.templateRepo.save(template);

    return { templateId };
  }
}
