import { NotFoundException } from '@nestjs/common'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type { IBillRepository } from '../../../domain/repositories/bill.repository.js'
import { GetBillUseCase } from './get-bill.use-case.js'

describe('GetBillUseCase', () => {
  it('returns bill when found and throws 404 when missing', async () => {
    const sample = { id: 'bill-1' } as StudentBillRecord
    const bills = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(sample)
        .mockResolvedValueOnce(null),
    } as unknown as IBillRepository

    const useCase = new GetBillUseCase(bills)
    await expect(useCase.execute('bill-1')).resolves.toEqual(sample)
    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundException)
  })
})
