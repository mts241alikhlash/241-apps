import { Injectable } from '@nestjs/common'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { ILetterDispositionRepository } from '../../../../disposition/domain/repositories/letter-disposition.repository.js'
import { IIncomingLetterRepository } from '../../../../incoming-letter/domain/repositories/incoming-letter.repository.js'
import { IOutgoingLetterRepository } from '../../../../outgoing-letter/domain/repositories/outgoing-letter.repository.js'
import type { DashboardSummary } from '../../../domain/dashboard.types.js'

@Injectable()
export class GetDashboardUseCase {
  constructor(
    private readonly outgoingLetters: IOutgoingLetterRepository,
    private readonly incomingLetters: IIncomingLetterRepository,
    private readonly dispositions: ILetterDispositionRepository,
    private readonly schoolTime: SchoolTimeService,
  ) {}

  async execute(year?: number): Promise<DashboardSummary> {
    const resolvedYear = year ?? this.schoolTime.yearMonth().year
    const [counts, incomingCount, pendingDispositionCount] = await Promise.all([
      this.outgoingLetters.countStatusByYear(resolvedYear),
      this.incomingLetters.countByYear(resolvedYear),
      this.dispositions.countPendingByYear(resolvedYear),
    ])
    return {
      year: resolvedYear,
      outgoingIssuedCount: counts.issued,
      outgoingDraftCount: counts.draft,
      outgoingReservedCount: counts.reserved,
      incomingCount,
      pendingDispositionCount,
    }
  }
}
