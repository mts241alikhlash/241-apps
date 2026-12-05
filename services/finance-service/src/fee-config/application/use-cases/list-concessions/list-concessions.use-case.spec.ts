import type { StudentFeeConcessionRecord } from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { ListConcessionsUseCase } from './list-concessions.use-case.js'

const SAMPLE: StudentFeeConcessionRecord = {
  id: 'conc-1',
  userId: 'user-1',
  feeTypeId: 'ft-1',
  discountType: 'PERCENTAGE',
  discountValueCents: 100_00n,
  effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
  effectiveTo: null,
  reason: 'Beasiswa yatim',
  isActive: true,
  approvedBy: 'treasurer-1',
  createdAt: new Date('2026-12-04T00:00:00.000Z'),
  updatedAt: new Date('2026-12-04T00:00:00.000Z'),
}

describe('ListConcessionsUseCase', () => {
  it('delegates filters to IFeeConfigRepository.listConcessions', async () => {
    const listConcessions = vi.fn().mockResolvedValue([SAMPLE])
    const useCase = new ListConcessionsUseCase({
      listConcessions,
    } as unknown as IFeeConfigRepository)

    const result = await useCase.execute({
      userId: 'user-1',
      feeTypeId: 'ft-1',
      isActive: true,
    })

    expect(result).toEqual([SAMPLE])
    expect(listConcessions).toHaveBeenCalledWith({
      userId: 'user-1',
      feeTypeId: 'ft-1',
      isActive: true,
    })
  })
})
