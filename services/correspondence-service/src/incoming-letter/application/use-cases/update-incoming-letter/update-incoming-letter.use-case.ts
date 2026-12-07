import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import type { IncomingLetterUrgency } from '../../../../shared/domain/enums.js'
import {
  normalizeNullableText,
  requireNonBlankText,
} from '../../../../shared/domain/text-normalization.policy.js'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import { parseIncomingLetterDate } from '../../../domain/policies/incoming-letter-date.policy.js'
import {
  IIncomingLetterRepository,
  type UpdateIncomingLetterRepoInput,
} from '../../../domain/repositories/incoming-letter.repository.js'

export interface UpdateIncomingLetterInput {
  id: string
  actorId: string
  originLetterNumber?: string
  letterDate?: string
  receivedDate?: string
  senderName?: string
  subject?: string
  urgency?: IncomingLetterUrgency
  summary?: string | null
}

@Injectable()
export class UpdateIncomingLetterUseCase {
  private readonly logger = new Logger(UpdateIncomingLetterUseCase.name)

  constructor(
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: UpdateIncomingLetterInput,
  ): Promise<IncomingLetterRecord> {
    const existing = await this.incomingLetters.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Surat masuk tidak ditemukan')
    }

    let nextReceivedDate: Date | undefined
    if (input.receivedDate !== undefined) {
      nextReceivedDate = this.schoolTime.today(
        parseIncomingLetterDate(input.receivedDate),
      )
      const nextAgendaYear = this.schoolTime.yearMonth(nextReceivedDate).year
      if (nextAgendaYear !== existing.agendaYear) {
        throw new ConflictException(
          'Tahun tanggal terima tidak dapat diubah setelah nomor agenda tercatat',
        )
      }
    }

    const repoInput: UpdateIncomingLetterRepoInput = {
      updatedById: input.actorId,
      ...(input.originLetterNumber !== undefined && {
        originLetterNumber: requireNonBlankText(
          input.originLetterNumber,
          'Nomor surat asal',
        ),
      }),
      ...(input.letterDate !== undefined && {
        letterDate: this.schoolTime.today(
          parseIncomingLetterDate(input.letterDate),
        ),
      }),
      ...(nextReceivedDate !== undefined && {
        receivedDate: nextReceivedDate,
      }),
      ...(input.senderName !== undefined && {
        senderName: requireNonBlankText(input.senderName, 'Pengirim surat'),
      }),
      ...(input.subject !== undefined && {
        subject: requireNonBlankText(input.subject, 'Perihal surat'),
      }),
      ...(input.urgency !== undefined && { urgency: input.urgency }),
      ...(input.summary !== undefined && {
        summary: normalizeNullableText(input.summary),
      }),
    }

    const updated = await this.incomingLetters.update(existing.id, repoInput)

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-incoming.update',
      resource: 'incoming_letter',
      resourceId: updated.id,
      metadata: {
        agendaYear: updated.agendaYear,
        agendaNumber: updated.agendaNumber,
        subject: updated.subject,
      },
    })

    return updated
  }
}
