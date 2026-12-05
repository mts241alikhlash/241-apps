import { BadRequestException, ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { FundTransferRecord } from '../../../domain/entities/fund-transfer.entity.js'
import type { IFundTransferRepository } from '../../../domain/repositories/fund-transfer.repository.js'
import { VoidFundTransferUseCase } from './void-fund-transfer.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

function sampleFundTransfer(
  overrides?: Partial<FundTransferRecord>,
): FundTransferRecord {
  return {
    id: 'ft-1',
    documentNumber: 'KT-202612-0002',
    transferDate: NOW,
    cashAccountId: 'cash-1',
    fromFundId: 'fund-1',
    toFundId: 'fund-2',
    amountCents: 300_000_00n,
    description: 'Subsidi ujian',
    status: 'POSTED',
    createdBy: ACTOR_ID,
    voidReason: null,
    journalEntryId: 'j-ft-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

describe('VoidFundTransferUseCase', () => {
  it('reverses journal with checkBalances: true and marks VOIDED', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
      reverseJournal: vi.fn().mockResolvedValue({ id: 'rev-1' }),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi.fn().mockResolvedValue(sampleFundTransfer()),
      markVoided: vi.fn((input) =>
        Promise.resolve(
          sampleFundTransfer({
            status: 'VOIDED',
            voidReason: input.voidReason,
          }),
        ),
      ),
    } as unknown as IFundTransferRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new VoidFundTransferUseCase(ledger, repo, auditLog)
    const voided = await useCase.execute({
      id: 'ft-1',
      voidReason: '  Batalkan subsidi  ',
      actorId: ACTOR_ID,
    })

    expect(voided.status).toBe('VOIDED')
    expect(ledger.reverseJournal).toHaveBeenCalledWith({
      journalEntryId: 'j-ft-1',
      reversedBy: ACTOR_ID,
      reversalDate: undefined,
      description: 'Batalkan subsidi',
      checkBalances: true,
      tx,
    })
  })

  it('rejects blank reason, already VOIDED transfer, and propagates PERIOD_CLOSED', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const ledger = {
      withTransaction: vi.fn((fn) => fn(tx)),
      reverseJournal: vi.fn(),
    } as unknown as ILedgerPort
    const repo = {
      findByIdForUpdate: vi.fn(),
      markVoided: vi.fn(),
    } as unknown as IFundTransferRepository
    const auditLog: IAuditLogPort = { create: vi.fn() }
    const useCase = new VoidFundTransferUseCase(ledger, repo, auditLog)

    await expect(
      useCase.execute({ id: 'ft-1', voidReason: '', actorId: ACTOR_ID }),
    ).rejects.toThrow(BadRequestException)

    vi.mocked(repo.findByIdForUpdate).mockResolvedValueOnce(
      sampleFundTransfer({ status: 'VOIDED' }),
    )
    await expect(
      useCase.execute({ id: 'ft-1', voidReason: 'Batal', actorId: ACTOR_ID }),
    ).rejects.toThrow(ConflictException)

    vi.mocked(repo.findByIdForUpdate).mockResolvedValueOnce(
      sampleFundTransfer(),
    )
    vi.mocked(ledger.reverseJournal).mockRejectedValueOnce(
      new ApiConflictException('PERIOD_CLOSED', 'Period closed'),
    )
    await expect(
      useCase.execute({ id: 'ft-1', voidReason: 'Batal', actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'PERIOD_CLOSED' })
    expect(repo.markVoided).not.toHaveBeenCalled()
  })
})
