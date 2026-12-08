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
import { UpdateCashierDepositUseCase } from './update-cashier-deposit.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function makeDeposit(
  status: CashierDepositRecord['status'],
): CashierDepositRecord {
  return {
    id: 'dep-1',
    depositNumber: 'STR-202612-0001',
    depositDate: NOW,
    submittedBy: 'tu-1',
    submittedAt: null,
    receivedBy: null,
    receivedAt: null,
    totalAmountCents: 150_000_00n,
    status,
    note: null,
    rejectionReason: status === 'REJECTED' ? 'Kurang Rp 50.000' : null,
    createdAt: NOW,
    updatedAt: NOW,
    items: [],
  }
}

describe('UpdateCashierDepositUseCase', () => {
  it('updates REJECTED deposit back to DRAFT with multi-source items and allows its own items', async () => {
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
        activeDepositId: null,
      },
    ]
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(makeDeposit('REJECTED')),
      lockCandidateSources: vi.fn().mockResolvedValue(candidates),
      updateDraft: vi.fn().mockResolvedValue(makeDeposit('DRAFT')),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new UpdateCashierDepositUseCase(ledger, repo, auditLog)
    const updated = await useCase.execute({
      id: 'dep-1',
      depositDate: NOW,
      items: [
        { sourceType: 'BILL_PAYMENT', sourceId: 'pay-1' },
        { sourceType: 'SAVINGS_DEPOSIT', sourceId: 'sav-1' },
      ],
      note: 'Revisi setoran',
      actorId: 'tu-1',
    })

    expect(updated.status).toBe('DRAFT')
    expect(repo.updateDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        totalAmountCents: 200_000_00n,
      }),
      tx,
    )
  })

  it('rejects editing SUBMITTED or RECEIVED deposits with 409', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(makeDeposit('SUBMITTED')),
      lockCandidateSources: vi.fn(),
      updateDraft: vi.fn(),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }

    const useCase = new UpdateCashierDepositUseCase(ledger, repo, auditLog)
    await expect(
      useCase.execute({
        id: 'dep-1',
        depositDate: NOW,
        items: [{ sourceType: 'BILL_PAYMENT', sourceId: 'pay-1' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)
  })
})
