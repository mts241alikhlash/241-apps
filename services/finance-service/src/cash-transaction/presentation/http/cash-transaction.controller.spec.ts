import { ConfigService } from '@nestjs/config'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { ApproveCashTransactionUseCase } from '../../application/use-cases/approve-cash-transaction/approve-cash-transaction.use-case.js'
import type { CreateCashTransactionUseCase } from '../../application/use-cases/create-cash-transaction/create-cash-transaction.use-case.js'
import type { GetCashTransactionUseCase } from '../../application/use-cases/get-cash-transaction/get-cash-transaction.use-case.js'
import type { ListCashTransactionsUseCase } from '../../application/use-cases/list-cash-transactions/list-cash-transactions.use-case.js'
import type { RejectCashTransactionUseCase } from '../../application/use-cases/reject-cash-transaction/reject-cash-transaction.use-case.js'
import type { SubmitCashTransactionUseCase } from '../../application/use-cases/submit-cash-transaction/submit-cash-transaction.use-case.js'
import type { UpdateCashTransactionUseCase } from '../../application/use-cases/update-cash-transaction/update-cash-transaction.use-case.js'
import type { VoidCashTransactionUseCase } from '../../application/use-cases/void-cash-transaction/void-cash-transaction.use-case.js'
import type { CashTransactionRecord } from '../../domain/entities/cash-transaction.entity.js'
import { CashTransactionWorkflowController } from './cash-transaction-workflow.controller.js'
import { CashTransactionController } from './cash-transaction.controller.js'

const ACTOR: AuthenticatedUser & { permissions?: string[] } = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: 'session-1',
  roles: ['TREASURER'],
  permissions: ['finance-transactions.create', 'finance-transactions.approve'],
}

const SAMPLE_TX: CashTransactionRecord = {
  id: 'tx-1',
  documentNumber: 'KM-202612-0001',
  direction: 'INFLOW',
  transactionDate: new Date('2026-12-04T00:00:00.000Z'),
  cashAccountId: 'cash-1',
  fundId: 'fund-1',
  categoryId: 'cat-1',
  amountCents: 125_000_50n,
  description: 'Infaq Jumat',
  counterparty: 'Jamaah',
  proofFileId: null,
  proofFile: null,
  status: 'APPROVED',
  budgetWarningConfirmed: false,
  createdBy: ACTOR.id,
  submittedAt: null,
  approvedBy: ACTOR.id,
  approvedAt: new Date('2026-12-04T03:00:00.000Z'),
  rejectionReason: null,
  voidReason: null,
  journalEntryId: 'j-1',
  createdAt: new Date('2026-12-04T03:00:00.000Z'),
  updatedAt: new Date('2026-12-04T03:00:00.000Z'),
}

describe('CashTransactionController & CashTransactionWorkflowController', () => {
  it('maps list, detail, create permissions/date, and workflow actions', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_TX],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const getExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const updateExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const submitExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const approveExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const rejectExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const voidExecute = vi.fn().mockResolvedValue(SAMPLE_TX)

    const controller = new CashTransactionController(
      { execute: listExecute } as unknown as ListCashTransactionsUseCase,
      { execute: getExecute } as unknown as GetCashTransactionUseCase,
      { execute: createExecute } as unknown as CreateCashTransactionUseCase,
      { execute: updateExecute } as unknown as UpdateCashTransactionUseCase,
      config,
    )
    const workflow = new CashTransactionWorkflowController(
      { execute: submitExecute } as unknown as SubmitCashTransactionUseCase,
      { execute: approveExecute } as unknown as ApproveCashTransactionUseCase,
      { execute: rejectExecute } as unknown as RejectCashTransactionUseCase,
      { execute: voidExecute } as unknown as VoidCashTransactionUseCase,
      config,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data[0].amount).toBe(125000.5)

    const detail = await controller.getById('tx-1')
    expect(detail.id).toBe('tx-1')

    await controller.create(ACTOR, {
      direction: 'OUTFLOW',
      transactionDate: '2026-12-04T17:30:00.000Z',
      cashAccountId: 'cash-1',
      fundId: 'fund-1',
      categoryId: 'cat-1',
      amount: 125000.5,
      description: 'Test',
      approveImmediately: true,
    })
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        transactionDate: new Date('2026-12-05T00:00:00.000Z'),
        amountCents: 125_000_50n,
        canApprove: true,
        canSubmit: false,
      }),
    )

    await workflow.approve(ACTOR, 'tx-1', { confirmOverBudget: true })
    expect(approveExecute).toHaveBeenCalledWith({
      id: 'tx-1',
      actorId: ACTOR.id,
      confirmOverBudget: true,
    })

    await workflow.void(ACTOR, 'tx-1', {
      voidReason: 'Salah',
      reversalDate: '2026-12-04',
    })
    expect(voidExecute).toHaveBeenCalledWith({
      id: 'tx-1',
      voidReason: 'Salah',
      reversalDate: new Date('2026-12-04T00:00:00.000Z'),
      actorId: ACTOR.id,
    })
  })
})
