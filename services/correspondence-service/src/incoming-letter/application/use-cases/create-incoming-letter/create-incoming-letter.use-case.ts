import { Injectable, Logger } from '@nestjs/common'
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
import { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'

export interface CreateIncomingLetterInput {
  actorId: string
  originLetterNumber: string
  letterDate: string
  receivedDate?: string
  senderName: string
  subject: string
  urgency?: IncomingLetterUrgency
  summary?: string | null
}

@Injectable()
export class CreateIncomingLetterUseCase {
  private readonly logger = new Logger(CreateIncomingLetterUseCase.name)

  constructor(
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly schoolTime: SchoolTimeService,
    private readonly createAuditLog: CreateAuditLogUseCase,
  ) {}

  async execute(
    input: CreateIncomingLetterInput,
  ): Promise<IncomingLetterRecord> {
    const originLetterNumber = requireNonBlankText(
      input.originLetterNumber,
      'Nomor surat asal',
    )
    const senderName = requireNonBlankText(input.senderName, 'Pengirim surat')
    const subject = requireNonBlankText(input.subject, 'Perihal surat')
    const letterDate = this.schoolTime.today(
      parseIncomingLetterDate(input.letterDate),
    )
    const receivedDate = input.receivedDate
      ? this.schoolTime.today(parseIncomingLetterDate(input.receivedDate))
      : this.schoolTime.today()
    const agendaYear = this.schoolTime.yearMonth(receivedDate).year
    const urgency: IncomingLetterUrgency = input.urgency ?? 'NORMAL'
    const summary = normalizeNullableText(input.summary) ?? null

    const created = await this.incomingLetters.createWithAgendaNumber({
      agendaYear,
      originLetterNumber,
      letterDate,
      receivedDate,
      senderName,
      subject,
      urgency,
      summary,
      createdById: input.actorId,
      updatedById: input.actorId,
    })

    await safeWriteAudit(this.logger, this.createAuditLog, {
      userId: input.actorId,
      action: 'correspondence-incoming.create',
      resource: 'incoming_letter',
      resourceId: created.id,
      metadata: {
        agendaYear: created.agendaYear,
        agendaNumber: created.agendaNumber,
        originLetterNumber: created.originLetterNumber,
      },
    })

    return created
  }
}
