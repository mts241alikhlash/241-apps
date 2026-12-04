import type { FiscalPeriod } from '../../../domain/entities/fiscal-period.entity.js'
import type { IFiscalPeriodRepository } from '../../../domain/repositories/fiscal-period.repository.js'
import { ListFiscalPeriodsUseCase } from './list-fiscal-periods.use-case.js'

describe('ListFiscalPeriodsUseCase', () => {
  it('delegates year filter to repository', async () => {
    const periods: FiscalPeriod[] = [
      {
        id: 'p-1',
        year: 2026,
        month: 12,
        status: 'OPEN',
        closedBy: null,
        closedAt: null,
        reopenReason: null,
        reopenedBy: null,
        reopenedAt: null,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    ]
    const repo = {
      findAll: vi.fn().mockResolvedValue(periods),
      close: vi.fn(),
      reopen: vi.fn(),
    } satisfies IFiscalPeriodRepository

    const useCase = new ListFiscalPeriodsUseCase(repo)
    const result = await useCase.execute({ year: 2026 })

    expect(result).toEqual(periods)
    expect(repo.findAll).toHaveBeenCalledWith(2026)
  })
})
