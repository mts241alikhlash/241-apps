import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { IIncomingLetterRepository } from '../../../../incoming-letter/domain/repositories/incoming-letter.repository.js'
import { IHrDirectoryPort } from '../../../../platform/hr-directory/hr-directory.port.js'
import { IProfileBatchPort } from '../../../../platform/profile-batch/profile-batch.port.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { LetterDispositionRecord } from '../../../domain/entities/letter-disposition.entity.js'
import { parseDispositionDueDate } from '../../../domain/policies/disposition-status.policy.js'
import { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'

const MAX_SNAPSHOT_LENGTH = 150

export interface CreateDispositionInput {
  incomingLetterId: string
  actorId: string
  assigneeUserId: string
  assigneeName?: string | null
  assigneePosition?: string | null
  instruction: string
  dueDate?: string | null
}

@Injectable()
export class CreateDispositionUseCase {
  private readonly logger = new Logger(CreateDispositionUseCase.name)

  constructor(
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly dispositions: ILetterDispositionRepository,
    private readonly hrDirectory: IHrDirectoryPort,
    private readonly profileBatch: IProfileBatchPort,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: CreateDispositionInput,
  ): Promise<LetterDispositionRecord> {
    const letter = await this.incomingLetters.findById(input.incomingLetterId)
    if (!letter) {
      throw new NotFoundException('Surat masuk tidak ditemukan')
    }

    const instruction = requireNonBlankText(
      input.instruction,
      'Instruksi disposisi',
    )
    const dueDate = input.dueDate
      ? this.schoolTime.today(parseDispositionDueDate(input.dueDate))
      : null

    const assignee = await this.resolveAssigneeSnapshot(
      input.assigneeUserId,
      input.assigneeName,
      input.assigneePosition,
    )

    const created = await this.dispositions.create({
      incomingLetterId: letter.id,
      assigneeUserId: input.assigneeUserId,
      assigneeNameSnapshot: assignee.name,
      assigneePositionSnapshot: assignee.position,
      instruction,
      dueDate,
      assignedById: input.actorId,
      updatedById: null,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-dispositions.create',
      resource: 'letter_disposition',
      resourceId: created.id,
      metadata: {
        incomingLetterId: created.incomingLetterId,
        assigneeUserId: created.assigneeUserId,
        status: created.status,
      },
    })

    return created
  }

  private async resolveAssigneeSnapshot(
    assigneeUserId: string,
    fallbackName?: string | null,
    fallbackPosition?: string | null,
  ): Promise<{ name: string; position: string | null }> {
    const [profileResult, hrResult] = await Promise.allSettled([
      this.profileBatch.findByUserIds([assigneeUserId]),
      this.hrDirectory.listDirectory(),
    ])

    let resolvedName: string | null = null
    if (profileResult.status === 'fulfilled') {
      const matched = profileResult.value.find(
        (item) => item.userId === assigneeUserId,
      )
      resolvedName = normalizeNullableText(matched?.name) ?? null
    } else {
      this.logger.warn(
        `Profile lookup degraded for disposition assignee: ${String(profileResult.reason)}`,
      )
    }

    let resolvedPosition: string | null = null
    if (hrResult.status === 'fulfilled') {
      const matched = hrResult.value.find(
        (item) => item.userId === assigneeUserId,
      )
      const joinedPositions = matched?.positions
        .map((position) => position.trim())
        .filter((position) => position.length > 0)
        .join(', ')
      resolvedPosition = normalizeNullableText(joinedPositions) ?? null
    } else {
      this.logger.warn(
        `HR directory lookup degraded for disposition assignee: ${String(hrResult.reason)}`,
      )
    }

    const name = resolvedName ?? normalizeNullableText(fallbackName) ?? null
    if (!name) {
      throw new BadRequestException(
        'Data penerima disposisi tidak ditemukan di direktori pegawai',
      )
    }

    const position =
      resolvedPosition ?? normalizeNullableText(fallbackPosition) ?? null

    return {
      name: name.slice(0, MAX_SNAPSHOT_LENGTH),
      position: position ? position.slice(0, MAX_SNAPSHOT_LENGTH) : null,
    }
  }
}
