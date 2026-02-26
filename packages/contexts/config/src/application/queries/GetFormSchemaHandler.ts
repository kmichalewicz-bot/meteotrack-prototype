import type { FormSchemaRepository } from '../../domain/ports/driven/FormSchemaRepository';
import type { FormSchemaData } from '../../domain/entities/FormSchema';

export class GetFormSchemaHandler {
  constructor(private readonly repo: FormSchemaRepository) {}

  async execute(formId: string): Promise<FormSchemaData | null> {
    return this.repo.getActive(formId);
  }
}
