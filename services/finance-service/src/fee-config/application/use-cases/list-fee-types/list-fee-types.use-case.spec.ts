import type { FeeTypeRecord } from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { ListFeeTypesUseCase } from './list-fee-types.use-case.js'

const SAMPLE: FeeTypeRecord = {
  id: 'ft-1',
  code: 'SPP_BULANAN',
  name: 'SPP Bulanan',
  fundId: 'fund-spp',
  categoryId: 'cat-spp',
  receivableCoaId: 'coa-1201',
  revenueCoaId: 'coa-4101',
  billingCycle: 'MONTHLY',
  defaultAmountCents: 150_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-04T00:00:00.000Z'),
  updatedAt: new Date('2026-12-04T00:00:00.000Z'),
}

describe('ListFeeTypesUseCase', () => {
  it('delegates filters to IFeeConfigRepository.listFeeTypes', async () => {
    const listFeeTypes = vi.fn().mockResolvedValue([SAMPLE])
    const useCase = new ListFeeTypesUseCase({
      listFeeTypes,
    } as unknown as IFeeConfigRepository)

    const result = await useCase.execute({
      isActive: true,
      fundId: 'fund-spp',
      billingCycle: 'MONTHLY',
      search: 'SPP',
    })

    expect(result).toEqual([SAMPLE])
    expect(listFeeTypes).toHaveBeenCalledWith({
      isActive: true,
      fundId: 'fund-spp',
      billingCycle: 'MONTHLY',
      search: 'SPP',
    })
  })
})
