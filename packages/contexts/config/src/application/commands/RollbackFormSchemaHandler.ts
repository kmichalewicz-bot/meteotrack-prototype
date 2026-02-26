import type { FormSchemaRepository } from '../../domain/ports/driven/FormSchemaRepository';
import type { ConfigAuditLogger } from '../../domain/ports/driven/AuditLogger';
import type { FormSchemaData } from '../../domain/entities/FormSchema';

export interface RollbackFormSchemaCommand {
  uid: string;
  formId: string;
  targetVersion: number;
  ipAddress: string;
  userAgent: string;
}

export class RollbackFormSchemaHandler {
  constructor(
    private readonly repo: FormSchemaRepository,
    private readonly auditLogger: ConfigAuditLogger,
  ) {}

  async execute(command: RollbackFormSchemaCommand): Promise<{ version: number }> {
    const versionData = await this.repo.getVersion(command.formId, command.targetVersion);
    if (!versionData) {
      throw new Error(`Version ${command.targetVersion} not found`);
    }

    const active = await this.repo.getActive(command.formId);
    const currentVersion = active?.version ?? 0;
    const nextVersion = currentVersion + 1;

    const restoredSchema: FormSchemaData = {
      ...versionData.snapshot,
      version: nextVersion,
      updated_by: command.uid,
      updated_at: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      status: 'active',
    };

    await this.repo.saveActive(command.formId, restoredSchema);

    await this.repo.saveVersion(command.formId, {
      version: nextVersion,
      created_at: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      created_by: command.uid,
      change_summary: `Rollback to version ${command.targetVersion}`,
      snapshot: restoredSchema,
    });

    await this.auditLogger.log(command.uid, 'rollback_form_schema', command.ipAddress, command.userAgent, {
      form_id: command.formId,
      from_version: currentVersion,
      to_version: command.targetVersion,
      new_version: nextVersion,
    });

    return { version: nextVersion };
  }
}
