import type { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { IOutgoingLetterRepository } from '../../../../outgoing-letter/domain/repositories/outgoing-letter.repository.js'
import { GetDashboardUseCase } from './get-dashboard.use-case.js'

describe('GetDashboardUseCase', () => {
  it('returns status counts for explicit year and zero Stage 2 placeholders', async () => {
    const countStatusByYear = vi.fn().mockResolvedValue({
      issued: 12,
      draft: 3,
      reserved: 2,
    })
    const useCase = new GetDashboardUseCase(
      { countStatusByYear } as unknown as IOutgoingLetterRepository,
      {
        yearMonth: vi.fn().mockReturnValue({ year: 2027, month: 1 }),
      } as unknown as SchoolTimeService,
    )

    await expect(useCase.execute(2026)).resolves.toEqual({
      year: 2026,
      outgoingIssuedCount: 12,
      outgoingDraftCount: 3,
      outgoingReservedCount: 2,
      incomingCount: 0,
      pendingDispositionCount: 0,
    })
    expect(countStatusByYear).toHaveBeenCalledWith(2026)
  })

  it('derives year from SCHOOL_TIME_ZONE when omitted', async () => {
    const countStatusByYear = vi.fn().mockResolvedValue({
      issued: 0,
      draft: 1,
      reserved: 0,
    })
    const useCase = new GetDashboardUseCase(
      { countStatusByYear } as unknown as IOutgoingLetterRepository,
      {
        yearMonth: vi.fn().mockReturnValue({ year: 2027, month: 1 }),
      } as unknown as SchoolTimeService,
    )

    await expect(useCase.execute()).resolves.toEqual({
      year: 2027,
      outgoingIssuedCount: 0,
      outgoingDraftCount: 1,
      outgoingReservedCount: 0,
      incomingCount: 0,
      pendingDispositionCount: 0,
    })
    expect(countStatusByYear).toHaveBeenCalledWith(2027)
  })
})
