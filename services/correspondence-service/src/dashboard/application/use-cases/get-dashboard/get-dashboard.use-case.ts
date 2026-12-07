import { Injectable } from '@nestjs/common'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import { IOutgoingLetterRepository } from '../../../../outgoing-letter/domain/repositories/outgoing-letter.repository.js'
import type { DashboardSummary } from '../../../domain/dashboard.types.js'

@Injectable()
export class GetDashboardUseCase {
  constructor(
    private readonly outgoingLetters: IOutgoingLetterRepository,
    private readonly schoolTime: SchoolTimeService,
  ) {}

  async execute(year?: number): Promise<DashboardSummary> {
    const resolvedYear = year ?? this.schoolTime.yearMonth().year
    const counts = await this.outgoingLetters.countStatusByYear(resolvedYear)
    return {
      year: resolvedYear,
      outgoingIssuedCount: counts.issued,
      outgoingDraftCount: counts.draft,
      outgoingReservedCount: counts.reserved,
      incomingCount: 0,
      pendingDispositionCount: 0,
    }
  }
}
