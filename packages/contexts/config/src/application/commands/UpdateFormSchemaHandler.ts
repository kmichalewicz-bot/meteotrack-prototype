import type { FormSchemaRepository } from '../../domain/ports/driven/FormSchemaRepository';
import type { ConfigAuditLogger } from '../../domain/ports/driven/AuditLogger';
import type { FormSchemaData, FormSchemaVersion } from '../../domain/entities/FormSchema';

export interface UpdateFormSchemaCommand {
  uid: string;
  formId: string;
  schema: Partial<FormSchemaData>;
  changeSummary?: string;
  ipAddress: string;
  userAgent: string;
}

export class UpdateFormSchemaHandler {
  constructor(
    private readonly repo: FormSchemaRepository,
    private readonly auditLogger: ConfigAuditLogger,
  ) {}

  async execute(command: UpdateFormSchemaCommand): Promise<{ version: number }> {
    if (!command.schema.id || !command.schema.app_id || !Array.isArray(command.schema.sections)) {
      throw new Error('Schema must have id, app_id, and sections');
    }

    const active = await this.repo.getActive(command.formId);
    const currentVersion = active?.version ?? 0;
    const nextVersion = currentVersion + 1;

    const fullSchema: FormSchemaData = {
      ...(command.schema as FormSchemaData),
      version: nextVersion,
      updated_by: command.uid,
      updated_at: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      status: 'active',
    };

    await this.repo.saveActive(command.formId, fullSchema);

    const versionData: FormSchemaVersion = {
      version: nextVersion,
      created_at: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      created_by: command.uid,
      change_summary: command.changeSummary ?? `Version ${nextVersion}`,
      snapshot: fullSchema,
    };

    await this.repo.saveVersion(command.formId, versionData);

    await this.auditLogger.log(command.uid, 'update_form_schema', command.ipAddress, command.userAgent, {
      form_id: command.formId,
      version: nextVersion,
    });

    return { version: nextVersion };
  }
}
