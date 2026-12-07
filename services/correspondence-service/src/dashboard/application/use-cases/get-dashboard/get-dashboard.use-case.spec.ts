import type { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { ILetterDispositionRepository } from '../../../../disposition/domain/repositories/letter-disposition.repository.js'
import type { IIncomingLetterRepository } from '../../../../incoming-letter/domain/repositories/incoming-letter.repository.js'
import type { IOutgoingLetterRepository } from '../../../../outgoing-letter/domain/repositories/outgoing-letter.repository.js'
import { GetDashboardUseCase } from './get-dashboard.use-case.js'

describe('GetDashboardUseCase', () => {
  it('returns live outgoing, incoming, and pending disposition counts for explicit year', async () => {
    const countStatusByYear = vi.fn().mockResolvedValue({
      issued: 12,
      draft: 3,
      reserved: 2,
    })
    const countByYear = vi.fn().mockResolvedValue(19)
    const countPendingByYear = vi.fn().mockResolvedValue(4)

    const useCase = new GetDashboardUseCase(
      { countStatusByYear } as unknown as IOutgoingLetterRepository,
      { countByYear } as unknown as IIncomingLetterRepository,
      { countPendingByYear } as unknown as ILetterDispositionRepository,
      {
        yearMonth: vi.fn().mockReturnValue({ year: 2027, month: 1 }),
      } as unknown as SchoolTimeService,
    )

    await expect(useCase.execute(2026)).resolves.toEqual({
      year: 2026,
      outgoingIssuedCount: 12,
      outgoingDraftCount: 3,
      outgoingReservedCount: 2,
      incomingCount: 19,
      pendingDispositionCount: 4,
    })
    expect(countStatusByYear).toHaveBeenCalledWith(2026)
    expect(countByYear).toHaveBeenCalledWith(2026)
    expect(countPendingByYear).toHaveBeenCalledWith(2026)
  })

  it('derives year from SCHOOL_TIME_ZONE when omitted', async () => {
    const countStatusByYear = vi.fn().mockResolvedValue({
      issued: 0,
      draft: 1,
      reserved: 0,
    })
    const countByYear = vi.fn().mockResolvedValue(7)
    const countPendingByYear = vi.fn().mockResolvedValue(2)

    const useCase = new GetDashboardUseCase(
      { countStatusByYear } as unknown as IOutgoingLetterRepository,
      { countByYear } as unknown as IIncomingLetterRepository,
      { countPendingByYear } as unknown as ILetterDispositionRepository,
      {
        yearMonth: vi.fn().mockReturnValue({ year: 2027, month: 1 }),
      } as unknown as SchoolTimeService,
    )

    await expect(useCase.execute()).resolves.toEqual({
      year: 2027,
      outgoingIssuedCount: 0,
      outgoingDraftCount: 1,
      outgoingReservedCount: 0,
      incomingCount: 7,
      pendingDispositionCount: 2,
    })
    expect(countStatusByYear).toHaveBeenCalledWith(2027)
    expect(countByYear).toHaveBeenCalledWith(2027)
    expect(countPendingByYear).toHaveBeenCalledWith(2027)
  })
})
