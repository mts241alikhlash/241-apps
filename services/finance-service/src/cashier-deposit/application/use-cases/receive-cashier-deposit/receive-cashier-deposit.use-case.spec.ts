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
import { ReceiveCashierDepositUseCase } from './receive-cashier-deposit.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function makeDeposit(
  status: CashierDepositRecord['status'],
): CashierDepositRecord {
  return {
    id: 'dep-1',
    depositNumber: 'STR-202612-0001',
    depositDate: NOW,
    submittedBy: 'tu-1',
    submittedAt: NOW,
    receivedBy: null,
    receivedAt: null,
    totalAmountCents: 150_000_00n,
    status,
    note: null,
    rejectionReason: null,
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: 'di-1',
        depositId: 'dep-1',
        sourceType: 'CASH_INFLOW',
        sourceId: 'cash-1',
        documentNumber: 'BKM-202612-0001',
        transactionDate: NOW,
        description: 'Infaq tunai',
        counterpartyUserId: null,
        counterpartyName: 'Hamba Allah',
        counterpartyCode: '',
        sourceStatus: 'APPROVED',
        amountCents: 150_000_00n,
        isActive: true,
        createdAt: NOW,
      },
    ],
  }
}

describe('ReceiveCashierDepositUseCase', () => {
  it('marks SUBMITTED multi-source deposit as RECEIVED', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
    } as unknown as ILedgerPort
    const candidate: DepositCandidateSourceRecord = {
      sourceType: 'CASH_INFLOW',
      sourceId: 'cash-1',
      documentNumber: 'BKM-202612-0001',
      sourceStatus: 'APPROVED',
      cashAccountType: 'CASH',
      paymentMethod: null,
      savingsType: null,
      cashDirection: 'INFLOW',
      amountCents: 150_000_00n,
      activeDepositId: 'dep-1',
    }
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(makeDeposit('SUBMITTED')),
      lockCandidateSources: vi.fn().mockResolvedValue([candidate]),
      markReceived: vi.fn().mockResolvedValue({
        ...makeDeposit('RECEIVED'),
        receivedBy: 'treasurer-1',
        receivedAt: NOW,
      }),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new ReceiveCashierDepositUseCase(ledger, repo, auditLog)
    const received = await useCase.execute({
      id: 'dep-1',
      actorId: 'treasurer-1',
    })

    expect(received.status).toBe('RECEIVED')
    expect(repo.markReceived).toHaveBeenCalledTimes(1)
  })

  it('rejects non-SUBMITTED deposits with 409', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(makeDeposit('DRAFT')),
      lockCandidateSources: vi.fn(),
      markReceived: vi.fn(),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }

    const useCase = new ReceiveCashierDepositUseCase(ledger, repo, auditLog)
    await expect(
      useCase.execute({ id: 'dep-1', actorId: 'treasurer-1' }),
    ).rejects.toThrow(ConflictException)
  })
})
