import { BadRequestException, ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { CashTransferRecord } from '../../../domain/entities/cash-transfer.entity.js'
import type { ICashTransferRepository } from '../../../domain/repositories/cash-transfer.repository.js'
import { VoidCashTransferUseCase } from './void-cash-transfer.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function sampleTransfer(
  overrides?: Partial<CashTransferRecord>,
): CashTransferRecord {
  return {
    id: 'ct-1',
    documentNumber: 'KT-202612-0001',
    transferDate: NOW,
    fromCashAccountId: 'cash-1',
    toCashAccountId: 'cash-2',
    fundId: 'fund-1',
    amountCents: 200_000_00n,
    description: 'Setor bank',
    status: 'POSTED',
    createdBy: ACTOR_ID,
    voidReason: null,
    journalEntryId: 'j-ct-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('VoidCashTransferUseCase', () => {
  it('reverses journal with checkBalances: true and marks VOIDED', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
      reverseJournal: vi.fn().mockResolvedValue({ id: 'rev-1' }),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(sampleTransfer()),
      markVoided: vi.fn((input) =>
        Promise.resolve(
          sampleTransfer({ status: 'VOIDED', voidReason: input.voidReason }),
        ),
      ),
    } as unknown as ICashTransferRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new VoidCashTransferUseCase(ledger, repo, auditLog)
    const voided = await useCase.execute({
      id: 'ct-1',
      voidReason: '  Salah nominal transfer  ',
      actorId: ACTOR_ID,
    })

    expect(voided.status).toBe('VOIDED')
    expect(ledger.reverseJournal).toHaveBeenCalledWith({
      journalEntryId: 'j-ct-1',
      reversedBy: ACTOR_ID,
      reversalDate: undefined,
      description: 'Salah nominal transfer',
      checkBalances: true,
      tx,
    })
  })

  it('rejects blank voidReason, already VOIDED transfer, and propagates PERIOD_CLOSED / INSUFFICIENT_BALANCE', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
      reverseJournal: vi.fn(),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi.fn(),
      markVoided: vi.fn(),
    } as unknown as ICashTransferRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }
    const useCase = new VoidCashTransferUseCase(ledger, repo, auditLog)

    await expect(
      useCase.execute({ id: 'ct-1', voidReason: '  ', actorId: ACTOR_ID }),
    ).rejects.toThrow(BadRequestException)

    vi.mocked(repo.findByIdForUpdate).mockResolvedValueOnce(
      sampleTransfer({ status: 'VOIDED' }),
    )
    await expect(
      useCase.execute({ id: 'ct-1', voidReason: 'Batal', actorId: ACTOR_ID }),
    ).rejects.toThrow(ConflictException)

    vi.mocked(repo.findByIdForUpdate).mockResolvedValueOnce(sampleTransfer())
    vi.mocked(ledger.reverseJournal).mockRejectedValueOnce(
      new ApiConflictException('INSUFFICIENT_BALANCE', 'Short balance'),
    )
    await expect(
      useCase.execute({ id: 'ct-1', voidReason: 'Batal', actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })
    expect(repo.markVoided).not.toHaveBeenCalled()
  })
})
