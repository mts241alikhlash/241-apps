import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'

@Injectable()
export class DeleteDispositionUseCase {
  private readonly logger = new Logger(DeleteDispositionUseCase.name)

  constructor(
    private readonly dispositions: ILetterDispositionRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.dispositions.findById(id)
    if (!existing) {
      throw new NotFoundException('Disposisi tidak ditemukan')
    }

    await this.dispositions.softDelete(existing.id, actorId)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-dispositions.delete',
      resource: 'letter_disposition',
      resourceId: existing.id,
      metadata: {
        incomingLetterId: existing.incomingLetterId,
        assigneeUserId: existing.assigneeUserId,
      },
    })
  }
}
