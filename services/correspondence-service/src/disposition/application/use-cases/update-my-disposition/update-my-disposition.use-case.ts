import { Injectable, Logger } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { DispositionStatus } from '../../../../shared/domain/enums.js'
import { normalizeNullableText } from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import {
  assertOwnDisposition,
  resolveDispositionCompletedAt,
} from '../../../domain/policies/disposition-status.policy.js'
import { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'

export interface UpdateMyDispositionInput {
  id: string
  actorId: string
  status?: DispositionStatus
  completionNote?: string | null
}

@Injectable()
export class UpdateMyDispositionUseCase {
  private readonly logger = new Logger(UpdateMyDispositionUseCase.name)

  constructor(
    private readonly dispositions: ILetterDispositionRepository,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UpdateMyDispositionInput,
  ): Promise<LetterDispositionWithLetterRecord> {
    const existing = await this.dispositions.findById(input.id)
    assertOwnDisposition(existing, input.actorId)

    const completedAt = resolveDispositionCompletedAt(
      existing.status,
      existing.completedAt,
      input.status,
    )

    const updated = await this.dispositions.update(existing.id, {
      updatedById: input.actorId,
      ...(input.status !== undefined && { status: input.status }),
      ...(input.completionNote !== undefined && {
        completionNote: normalizeNullableText(input.completionNote),
      }),
      ...(completedAt !== undefined && { completedAt }),
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-dispositions.update-own',
      resource: 'letter_disposition',
      resourceId: updated.id,
      metadata: {
        incomingLetterId: updated.incomingLetterId,
        previousStatus: existing.status,
        status: updated.status,
      },
    })

    return {
      ...updated,
      incomingLetter: existing.incomingLetter,
    }
  }
}
