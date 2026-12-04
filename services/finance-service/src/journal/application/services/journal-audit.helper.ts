import type { Logger } from '@nestjs/common'
import type {
  CreateAuditLogInput,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'

export async function safeWriteJournalAudit(
  logger: Logger,
  auditLog: IAuditLogPort,
  entry: CreateAuditLogInput,
): Promise<void> {
  try {
    await auditLog.create(entry)
  } catch (error: unknown) {
    logger.error(
      `Audit write failed for ${entry.action} on ${entry.resourceId ?? 'unknown'}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    )
  }
}
