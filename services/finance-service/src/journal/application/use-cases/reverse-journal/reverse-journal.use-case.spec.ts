import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import type {
  ILedgerPort,
  PostedJournal,
} from '../../../../ledger/domain/ledger.port.js'
import { ReverseJournalUseCase } from './reverse-journal.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const ORIG_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const REV_DATE = new Date('2026-12-04T00:00:00.000Z')
const NOW = new Date('2026-12-04T01:00:00.000Z')

const SAMPLE_REVERSAL: PostedJournal = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  entryNumber: 'JU-202612-0005',
  entryDate: REV_DATE,
  description: 'Koreksi salah nominal',
  sourceType: 'REVERSAL',
  sourceId: null,
  sourceRef: null,
  status: 'POSTED',
  reversesEntryId: ORIG_ID,
  reversedByEntryId: null,
  createdBy: ACTOR_ID,
  createdAt: NOW,
  lines: [
    {
      id: 'l-1',
      lineOrder: 1,
      accountId: 'acc-1',
      fundId: 'fund-1',
      categoryId: null,
      debitCents: 0n,
      creditCents: 100_000_00n,
      memo: null,
    },
    {
      id: 'l-2',
      lineOrder: 2,
      accountId: 'acc-2',
      fundId: 'fund-1',
      categoryId: null,
      debitCents: 100_000_00n,
      creditCents: 0n,
      memo: null,
    },
  ],
}

function createHarness() {
  const ledger: ILedgerPort = {
    withTransaction: vi.fn(),
    postJournal: vi.fn(),
    reverseJournal: vi.fn().mockResolvedValue(SAMPLE_REVERSAL),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }
  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }
  const useCase = new ReverseJournalUseCase(ledger, auditLog)
  return { useCase, ledger, auditLog }
}

describe('ReverseJournalUseCase', () => {
  it('delegates reversal with trimmed reason, checkBalances: true, and writes audit log', async () => {
    const { useCase, ledger, auditLog } = createHarness()

    const result = await useCase.execute({
      journalEntryId: ORIG_ID,
      reason: '  Koreksi salah nominal  ',
      reversalDate: REV_DATE,
      actorId: ACTOR_ID,
    })

    expect(result).toEqual(SAMPLE_REVERSAL)
    expect(ledger.reverseJournal).toHaveBeenCalledWith({
      journalEntryId: ORIG_ID,
      reversedBy: ACTOR_ID,
      reversalDate: REV_DATE,
      description: 'Koreksi salah nominal',
      checkBalances: true,
    })
    expect(auditLog.create).toHaveBeenCalledWith({
      userId: ACTOR_ID,
      action: 'finance-journals.reverse',
      resource: 'finance-journals',
      resourceId: SAMPLE_REVERSAL.id,
      metadata: {
        entryNumber: 'JU-202612-0005',
        reversesEntryId: ORIG_ID,
        entryDate: '2026-12-04',
        reason: 'Koreksi salah nominal',
      },
    })
  })

  it('forwards undefined reversalDate when omitted so ledger defaults to original entryDate', async () => {
    const { useCase, ledger } = createHarness()

    await useCase.execute({
      journalEntryId: ORIG_ID,
      reason: 'Batalkan jurnal',
      actorId: ACTOR_ID,
    })

    expect(ledger.reverseJournal).toHaveBeenCalledWith({
      journalEntryId: ORIG_ID,
      reversedBy: ACTOR_ID,
      reversalDate: undefined,
      description: 'Batalkan jurnal',
      checkBalances: true,
    })
  })

  it('rejects blank or whitespace reason with 400 without calling ledger or audit log', async () => {
    const { useCase, ledger, auditLog } = createHarness()

    await expect(
      useCase.execute({
        journalEntryId: ORIG_ID,
        reason: '   ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    expect(ledger.reverseJournal).not.toHaveBeenCalled()
    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('propagates 409 PERIOD_CLOSED, 409 INSUFFICIENT_BALANCE, already-REVERSED 409, and 404 without writing audit log', async () => {
    const { useCase, ledger, auditLog } = createHarness()

    vi.mocked(ledger.reverseJournal).mockRejectedValueOnce(
      new ApiConflictException('PERIOD_CLOSED', 'Fiscal period is closed'),
    )
    await expect(
      useCase.execute({
        journalEntryId: ORIG_ID,
        reason: 'Closed period test',
        reversalDate: REV_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'PERIOD_CLOSED' })

    vi.mocked(ledger.reverseJournal).mockRejectedValueOnce(
      new ApiConflictException(
        'INSUFFICIENT_BALANCE',
        'Insufficient cash account balance',
      ),
    )
    await expect(
      useCase.execute({
        journalEntryId: ORIG_ID,
        reason: 'Negative post-reversal balance',
        reversalDate: REV_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' })

    vi.mocked(ledger.reverseJournal).mockRejectedValueOnce(
      new ConflictException('Journal entry has already been reversed'),
    )
    await expect(
      useCase.execute({
        journalEntryId: ORIG_ID,
        reason: 'Already reversed',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)

    vi.mocked(ledger.reverseJournal).mockRejectedValueOnce(
      new NotFoundException('Journal entry not found'),
    )
    await expect(
      useCase.execute({
        journalEntryId: ORIG_ID,
        reason: 'Missing entry',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('still returns the reversal entry and logs error when audit write fails after commit', async () => {
    const { useCase, auditLog } = createHarness()
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity-service down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const result = await useCase.execute({
        journalEntryId: ORIG_ID,
        reason: 'Reversal during audit outage',
        reversalDate: REV_DATE,
        actorId: ACTOR_ID,
      })

      expect(result).toEqual(SAMPLE_REVERSAL)
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
