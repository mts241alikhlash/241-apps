import type { Logger } from '@nestjs/common'
import type {
  CreateAuditLogInput,
  CreateAuditLogUseCase,
} from '@mts241alikhlash/nest-core/audit-log'

export async function safeWriteAudit(
  logger: Logger,
  createAuditLog: CreateAuditLogUseCase,
  entry: CreateAuditLogInput,
): Promise<void> {
  try {
    await createAuditLog.execute(entry)
  } catch (error: unknown) {
    logger.error(
      `Audit write failed for ${entry.action} on ${entry.resourceId ?? 'unknown'}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    )
  }
}
