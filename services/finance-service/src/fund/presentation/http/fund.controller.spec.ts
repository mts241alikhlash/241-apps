import type { CreateFundUseCase } from '../../application/use-cases/create-fund/create-fund.use-case.js'
import type { DeleteFundUseCase } from '../../application/use-cases/delete-fund/delete-fund.use-case.js'
import type { ListFundsUseCase } from '../../application/use-cases/list-funds/list-funds.use-case.js'
import type { SetFundStatusUseCase } from '../../application/use-cases/set-fund-status/set-fund-status.use-case.js'
import type { UpdateFundUseCase } from '../../application/use-cases/update-fund/update-fund.use-case.js'
import type { FundWithBalance } from '../../domain/entities/fund.entity.js'
import { FundController } from './fund.controller.js'

const SAMPLE_FUND: FundWithBalance = {
  id: 'fund-spp',
  code: 'SPP',
  name: 'SPP & Operasional',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  cashBalanceCents: 750_000_00n,
}

describe('FundController', () => {
  it('maps funds with live cashBalance and omits deletedAt', async () => {
    const controller = new FundController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_FUND]),
      } as unknown as ListFundsUseCase,
      {
        execute: vi
          .fn()
          .mockResolvedValue({ ...SAMPLE_FUND, cashBalanceCents: 0n }),
      } as unknown as CreateFundUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_FUND),
      } as unknown as UpdateFundUseCase,
      {
        execute: vi.fn().mockResolvedValue({ ...SAMPLE_FUND, isActive: false }),
      } as unknown as SetFundStatusUseCase,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as DeleteFundUseCase,
    )

    const listed = await controller.list({})
    expect(listed[0].cashBalance).toBe(750000)
    expect(listed[0]).not.toHaveProperty('deletedAt')
  })
})
