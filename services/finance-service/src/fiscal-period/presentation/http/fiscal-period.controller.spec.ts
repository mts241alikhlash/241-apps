import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { CloseFiscalPeriodUseCase } from '../../application/use-cases/close-fiscal-period/close-fiscal-period.use-case.js'
import type { ListFiscalPeriodsUseCase } from '../../application/use-cases/list-fiscal-periods/list-fiscal-periods.use-case.js'
import type { ReopenFiscalPeriodUseCase } from '../../application/use-cases/reopen-fiscal-period/reopen-fiscal-period.use-case.js'
import type { FiscalPeriod } from '../../domain/entities/fiscal-period.entity.js'
import { FiscalPeriodController } from './fiscal-period.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: '22222222-2222-4222-8222-222222222222',
  roles: ['TREASURER'],
}

const SAMPLE_PERIOD: FiscalPeriod = {
  id: '33333333-3333-4333-8333-333333333333',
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
}

describe('FiscalPeriodController', () => {
  it('maps listed, closed, and reopened periods to response DTOs', async () => {
    const listPeriods = {
      execute: vi.fn().mockResolvedValue([SAMPLE_PERIOD]),
    } as unknown as ListFiscalPeriodsUseCase
    const closePeriod = {
      execute: vi.fn().mockResolvedValue({
        ...SAMPLE_PERIOD,
        status: 'CLOSED',
        closedBy: ACTOR.id,
        closedAt: new Date('2026-12-31T00:00:00.000Z'),
      }),
    } as unknown as CloseFiscalPeriodUseCase
    const reopenPeriod = {
      execute: vi.fn().mockResolvedValue({
        ...SAMPLE_PERIOD,
        status: 'OPEN',
        reopenReason: 'Adjustment',
        reopenedBy: ACTOR.id,
        reopenedAt: new Date('2027-01-02T00:00:00.000Z'),
      }),
    } as unknown as ReopenFiscalPeriodUseCase

    const controller = new FiscalPeriodController(
      listPeriods,
      closePeriod,
      reopenPeriod,
    )

    const listResult = await controller.list({ year: 2026 })
    expect(listResult).toHaveLength(1)
    expect(listResult[0].createdAt).toBe('2026-12-01T00:00:00.000Z')

    const closeResult = await controller.close(ACTOR, 2026, 12)
    expect(closeResult.status).toBe('CLOSED')
    expect(closeResult.closedBy).toBe(ACTOR.id)

    const reopenResult = await controller.reopen(ACTOR, 2026, 12, {
      reopenReason: 'Adjustment',
    })
    expect(reopenResult.status).toBe('OPEN')
    expect(reopenResult.reopenReason).toBe('Adjustment')
  })
})
