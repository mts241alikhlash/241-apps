import { ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type {
  CashierDepositRecord,
  DepositCandidateSourceRecord,
} from '../../../domain/entities/cashier-deposit.entity.js'
import type { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { SubmitCashierDepositUseCase } from './submit-cashier-deposit.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function makeDraft(): CashierDepositRecord {
  return {
    id: 'dep-1',
    depositNumber: 'STR-202612-0001',
    depositDate: NOW,
    submittedBy: 'tu-1',
    submittedAt: null,
    receivedBy: null,
    receivedAt: null,
    totalAmountCents: 200_000_00n,
    status: 'DRAFT',
    note: null,
    rejectionReason: null,
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: 'di-1',
        depositId: 'dep-1',
        sourceType: 'BILL_PAYMENT',
        sourceId: 'pay-1',
        documentNumber: 'KWT-202612-0001',
        transactionDate: NOW,
        description: 'Pembayaran Tagihan',
        counterpartyUserId: 'stu-1',
        counterpartyName: 'Ahmad',
        counterpartyCode: '241001',
        sourceStatus: 'POSTED',
        amountCents: 150_000_00n,
        isActive: true,
        createdAt: NOW,
      },
      {
        id: 'di-2',
        depositId: 'dep-1',
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0001',
        transactionDate: NOW,
        description: 'Setoran Tabungan Santri',
        counterpartyUserId: 'stu-1',
        counterpartyName: 'Ahmad',
        counterpartyCode: '241001',
        sourceStatus: 'POSTED',
        amountCents: 50_000_00n,
        isActive: true,
        createdAt: NOW,
      },
    ],
  }
}

describe('SubmitCashierDepositUseCase', () => {
  it('submits DRAFT deposit when all multi-source items remain valid', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
    } as unknown as ILedgerPort
    const candidates: DepositCandidateSourceRecord[] = [
      {
        sourceType: 'BILL_PAYMENT',
        sourceId: 'pay-1',
        documentNumber: 'KWT-202612-0001',
        sourceStatus: 'POSTED',
        cashAccountType: 'CASH',
        paymentMethod: 'CASH',
        savingsType: null,
        cashDirection: null,
        amountCents: 150_000_00n,
        activeDepositId: 'dep-1',
      },
      {
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0001',
        sourceStatus: 'POSTED',
        cashAccountType: 'CASH',
        paymentMethod: null,
        savingsType: 'DEPOSIT',
        cashDirection: null,
        amountCents: 50_000_00n,
        activeDepositId: 'dep-1',
      },
    ]
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(makeDraft()),
      lockCandidateSources: vi.fn().mockResolvedValue(candidates),
      markSubmitted: vi.fn().mockResolvedValue({
        ...makeDraft(),
        status: 'SUBMITTED',
        submittedAt: NOW,
      }),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new SubmitCashierDepositUseCase(ledger, repo, auditLog)
    const submitted = await useCase.execute({ id: 'dep-1', actorId: 'tu-1' })

    expect(submitted.status).toBe('SUBMITTED')
    expect(repo.markSubmitted).toHaveBeenCalledTimes(1)
  })

  it('rejects submission with 409 if an attached savings deposit was voided after draft creation', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
    } as unknown as ILedgerPort
    const candidates: DepositCandidateSourceRecord[] = [
      {
        sourceType: 'BILL_PAYMENT',
        sourceId: 'pay-1',
        documentNumber: 'KWT-202612-0001',
        sourceStatus: 'POSTED',
        cashAccountType: 'CASH',
        paymentMethod: 'CASH',
        savingsType: null,
        cashDirection: null,
        amountCents: 150_000_00n,
        activeDepositId: 'dep-1',
      },
      {
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0001',
        sourceStatus: 'VOIDED',
        cashAccountType: 'CASH',
        paymentMethod: null,
        savingsType: 'DEPOSIT',
        cashDirection: null,
        amountCents: 50_000_00n,
        activeDepositId: 'dep-1',
      },
    ]
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(makeDraft()),
      lockCandidateSources: vi.fn().mockResolvedValue(candidates),
      markSubmitted: vi.fn(),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }

    const useCase = new SubmitCashierDepositUseCase(ledger, repo, auditLog)
    await expect(
      useCase.execute({ id: 'dep-1', actorId: 'tu-1' }),
    ).rejects.toThrow(ConflictException)
    expect(repo.markSubmitted).not.toHaveBeenCalled()
  })
})
