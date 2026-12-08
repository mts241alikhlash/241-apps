import type { TransferConfirmationRecord } from '../../../domain/entities/transfer-confirmation.entity.js'
import type { ITransferConfirmationRepository } from '../../../domain/repositories/transfer-confirmation.repository.js'
import { ListTransferConfirmationsUseCase } from './list-transfer-confirmations.use-case.js'

describe('ListTransferConfirmationsUseCase', () => {
  it('applies default page and limit and forwards filters', async () => {
    const expected = {
      data: [] as TransferConfirmationRecord[],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    }
    const repo: ITransferConfirmationRepository = {
      findPaginated: vi.fn().mockResolvedValue(expected),
      findById: vi.fn(),
      findByIdForPayer: vi.fn(),
      findByIdForUpdate: vi.fn(),
      createWithProofAndItems: vi.fn(),
      markApproved: vi.fn(),
      markRejected: vi.fn(),
    }

    const useCase = new ListTransferConfirmationsUseCase(repo)
    const res = await useCase.execute({ status: 'PENDING', search: 'Ahmad' })

    expect(res).toEqual(expected)
    expect(repo.findPaginated).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      payerUserId: undefined,
      status: 'PENDING',
      targetCashAccountId: undefined,
      fromDate: undefined,
      toDate: undefined,
      search: 'Ahmad',
    })
  })
})
