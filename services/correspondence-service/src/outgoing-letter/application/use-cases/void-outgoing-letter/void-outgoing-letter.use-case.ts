import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { requireNonBlankText } from '../../../../shared/domain/text-normalization.policy.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import { assertOutgoingLetterVoidable } from '../../../domain/policies/outgoing-letter-lifecycle.policy.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

export interface VoidOutgoingLetterInput {
  id: string
  actorId: string
  voidReason: string
}

@Injectable()
export class VoidOutgoingLetterUseCase {
  private readonly logger = new Logger(VoidOutgoingLetterUseCase.name)

  constructor(
    private readonly letters: IOutgoingLetterRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(input: VoidOutgoingLetterInput): Promise<OutgoingLetterRecord> {
    const existing = await this.letters.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }

    assertOutgoingLetterVoidable(existing.status)
    const voidReason = requireNonBlankText(
      input.voidReason,
      'Alasan pembatalan',
    )

    const voided = await this.letters.markVoid(existing.id, {
      voidReason,
      voidedAt: new Date(),
      voidedById: input.actorId,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-letters.void',
      resource: 'outgoing_letter',
      resourceId: voided.id,
      metadata: {
        letterNumber: voided.letterNumber,
        voidReason,
      },
    })

    return voided
  }
}
