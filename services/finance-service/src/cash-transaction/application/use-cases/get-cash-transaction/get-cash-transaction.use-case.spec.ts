import { NotFoundException } from '@nestjs/common'
import type { CashTransactionRecord } from '../../../domain/entities/cash-transaction.entity.js'
import type { ICashTransactionRepository } from '../../../domain/repositories/cash-transaction.repository.js'
import { GetCashTransactionUseCase } from './get-cash-transaction.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_TX: CashTransactionRecord = {
  id: 'tx-1',
  documentNumber: 'KM-202612-0001',
  direction: 'INFLOW',
  transactionDate: NOW,
  cashAccountId: 'cash-1',
  fundId: 'fund-1',
  categoryId: 'cat-1',
  amountCents: 100_000_00n,
  description: 'Infaq',
  counterparty: null,
  proofFileId: null,
  proofFile: null,
  status: 'APPROVED',
  budgetWarningConfirmed: false,
  createdBy: 'actor-1',
  submittedAt: null,
  approvedBy: 'actor-1',
  approvedAt: NOW,
  rejectionReason: null,
  voidReason: null,
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
}

describe('GetCashTransactionUseCase', () => {
  it('returns transaction when found', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(SAMPLE_TX),
    } as unknown as ICashTransactionRepository

    const result = await new GetCashTransactionUseCase(repo).execute('tx-1')
    expect(result).toEqual(SAMPLE_TX)
  })

  it('throws 404 NotFoundException when transaction is missing', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as ICashTransactionRepository

    await expect(
      new GetCashTransactionUseCase(repo).execute('missing'),
    ).rejects.toThrow(NotFoundException)
  })
})
