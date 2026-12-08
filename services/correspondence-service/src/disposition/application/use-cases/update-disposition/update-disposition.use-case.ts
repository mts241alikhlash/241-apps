import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { DispositionStatus } from '../../../../shared/domain/enums.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterDispositionRecord } from '../../../domain/entities/letter-disposition.entity.js'
import {
  parseDispositionDueDate,
  resolveDispositionCompletedAt,
} from '../../../domain/policies/disposition-status.policy.js'
import {
  ILetterDispositionRepository,
  type UpdateDispositionRepoInput,
} from '../../../domain/repositories/letter-disposition.repository.js'

export interface UpdateDispositionInput {
  id: string
  actorId: string
  instruction?: string
  dueDate?: string | null
  status?: DispositionStatus
  completionNote?: string | null
}

@Injectable()
export class UpdateDispositionUseCase {
  private readonly logger = new Logger(UpdateDispositionUseCase.name)

  constructor(
    private readonly dispositions: ILetterDispositionRepository,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UpdateDispositionInput,
  ): Promise<LetterDispositionRecord> {
    const existing = await this.dispositions.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Disposisi tidak ditemukan')
    }

    const instruction =
      input.instruction !== undefined
        ? requireNonBlankText(input.instruction, 'Instruksi disposisi')
        : undefined

    let dueDate: Date | null | undefined
    if (input.dueDate !== undefined) {
      dueDate =
        input.dueDate === null
          ? null
          : this.schoolTime.today(parseDispositionDueDate(input.dueDate))
    }

    const completedAt = resolveDispositionCompletedAt(
      existing.status,
      existing.completedAt,
      input.status,
    )

    const repoInput: UpdateDispositionRepoInput = {
      updatedById: input.actorId,
      ...(instruction !== undefined && { instruction }),
      ...(dueDate !== undefined && { dueDate }),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.completionNote !== undefined && {
        completionNote: normalizeNullableText(input.completionNote),
      }),
      ...(completedAt !== undefined && { completedAt }),
    }

    const updated = await this.dispositions.update(existing.id, repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-dispositions.update',
      resource: 'letter_disposition',
      resourceId: updated.id,
      metadata: {
        incomingLetterId: updated.incomingLetterId,
        assigneeUserId: updated.assigneeUserId,
        previousStatus: existing.status,
        status: updated.status,
        onBehalfOfAssignee: updated.assigneeUserId !== input.actorId,
      },
    })

    return updated
  }
}
