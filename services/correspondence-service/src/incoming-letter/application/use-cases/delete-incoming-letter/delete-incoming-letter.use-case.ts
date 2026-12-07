import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'

@Injectable()
export class DeleteIncomingLetterUseCase {
  private readonly logger = new Logger(DeleteIncomingLetterUseCase.name)

  constructor(
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.incomingLetters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat masuk tidak ditemukan')
    }

    await this.incomingLetters.softDelete(existing.id, actorId)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: actorId,
      action: 'correspondence-incoming.delete',
      resource: 'incoming_letter',
      resourceId: existing.id,
      metadata: {
        agendaYear: existing.agendaYear,
        agendaNumber: existing.agendaNumber,
        subject: existing.subject,
      },
    })
  }
}
