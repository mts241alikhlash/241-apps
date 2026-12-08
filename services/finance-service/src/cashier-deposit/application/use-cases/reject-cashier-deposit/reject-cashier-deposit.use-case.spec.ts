import { BadRequestException, ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import type { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { RejectCashierDepositUseCase } from './reject-cashier-deposit.use-case.js'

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
    items: [],
  }
}

describe('RejectCashierDepositUseCase', () => {
  it('requires non-empty rejectionReason', async () => {
    const ledger = { withTransaction: vi.fn() } as unknown as ILedgerPort
    const repo = {} as ICashierDepositRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }
    const useCase = new RejectCashierDepositUseCase(ledger, repo, auditLog)

    await expect(
      useCase.execute({
        id: 'dep-1',
        rejectionReason: '   ',
        actorId: 'treasurer-1',
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects SUBMITTED deposit and blocks non-SUBMITTED with 409', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi
        .fn()
        .mockResolvedValueOnce(makeDeposit('SUBMITTED'))
        .mockResolvedValueOnce(makeDeposit('RECEIVED')),
      markRejected: vi.fn().mockResolvedValue({
        ...makeDeposit('REJECTED'),
        rejectionReason: 'Uang fisik kurang Rp 50.000',
        receivedBy: 'treasurer-1',
        receivedAt: NOW,
      }),
    } as unknown as ICashierDepositRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new RejectCashierDepositUseCase(ledger, repo, auditLog)
    const rejected = await useCase.execute({
      id: 'dep-1',
      rejectionReason: ' Uang fisik kurang Rp 50.000 ',
      actorId: 'treasurer-1',
    })
    expect(rejected.status).toBe('REJECTED')
    expect(repo.markRejected).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'dep-1',
        rejectionReason: 'Uang fisik kurang Rp 50.000',
        receivedBy: 'treasurer-1',
      }),
      tx,
    )

    await expect(
      useCase.execute({
        id: 'dep-1',
        rejectionReason: 'Sudah diterima',
        actorId: 'treasurer-1',
      }),
    ).rejects.toThrow(ConflictException)
  })
})
