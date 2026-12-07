import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { assertOutgoingLetterDeletable } from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

@Injectable()
export class DeleteOutgoingLetterUseCase {
  private readonly logger = new Logger(DeleteOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.letters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }

    assertOutgoingLetterDeletable(existing.status)
    await this.letters.softDelete(existing.id, actorId)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-letters.delete',
      resource: 'outgoing_letter',
      resourceId: existing.id,
      metadata: {
        subject: existing.subject,
      },
    })
  }
}
