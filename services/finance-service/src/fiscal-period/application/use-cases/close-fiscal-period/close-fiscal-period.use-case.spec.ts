import { BadRequestException } from '@nestjs/common'
import type { FiscalPeriod } from '../../../domain/entities/fiscal-period.entity.js'
import type { IFiscalPeriodRepository } from '../../../domain/repositories/fiscal-period.repository.js'
import { CloseFiscalPeriodUseCase } from './close-fiscal-period.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

describe('CloseFiscalPeriodUseCase', () => {
  it('closes valid period via repository', async () => {
    const closed: FiscalPeriod = {
      id: 'p-1',
      year: 2026,
      month: 12,
      status: 'CLOSED',
      closedBy: ACTOR_ID,
      closedAt: new Date('2026-12-31T00:00:00.000Z'),
      reopenReason: null,
      reopenedBy: null,
      reopenedAt: null,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-31T00:00:00.000Z'),
    }
    const repo = {
      findAll: vi.fn(),
      close: vi.fn().mockResolvedValue(closed),
      reopen: vi.fn(),
    } satisfies IFiscalPeriodRepository

    const useCase = new CloseFiscalPeriodUseCase(repo)
    const result = await useCase.execute({
      year: 2026,
      month: 12,
      actorId: ACTOR_ID,
    })

    expect(result).toEqual(closed)
    expect(repo.close).toHaveBeenCalledWith({
      year: 2026,
      month: 12,
      actorId: ACTOR_ID,
    })
  })

  it('rejects invalid month or year before calling repository', async () => {
    const repo = {
      findAll: vi.fn(),
      close: vi.fn(),
      reopen: vi.fn(),
    } satisfies IFiscalPeriodRepository

    const useCase = new CloseFiscalPeriodUseCase(repo)

    await expect(
      useCase.execute({ year: 2026, month: 13, actorId: ACTOR_ID }),
    ).rejects.toThrow(BadRequestException)
    await expect(
      useCase.execute({ year: 1999, month: 1, actorId: ACTOR_ID }),
    ).rejects.toThrow(BadRequestException)
    expect(repo.close).not.toHaveBeenCalled()
  })
})
