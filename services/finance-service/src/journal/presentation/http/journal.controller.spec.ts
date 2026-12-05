import { ConfigService } from '@nestjs/config'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { GetJournalUseCase } from '../../application/use-cases/get-journal/get-journal.use-case.js'
import type { ListJournalsUseCase } from '../../application/use-cases/list-journals/list-journals.use-case.js'
import type { PostManualJournalUseCase } from '../../application/use-cases/post-manual-journal/post-manual-journal.use-case.js'
import type { PostOpeningBalanceUseCase } from '../../application/use-cases/post-opening-balance/post-opening-balance.use-case.js'
import type { ReverseJournalUseCase } from '../../application/use-cases/reverse-journal/reverse-journal.use-case.js'
import type { JournalEntryRecord } from '../../domain/entities/journal-entry.entity.js'
import { JournalController } from './journal.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: 'session-1',
  roles: ['TREASURER'],
}

const SAMPLE_ENTRY: JournalEntryRecord = {
  id: 'entry-1',
  entryNumber: 'JU-202612-0001',
  entryDate: new Date('2026-12-04T00:00:00.000Z'),
  description: 'Penyesuaian',
  sourceType: 'MANUAL_ADJUSTMENT',
  sourceId: null,
  sourceRef: null,
  status: 'POSTED',
  reversesEntryId: null,
  reversedByEntryId: null,
  createdBy: ACTOR.id,
  createdAt: new Date('2026-12-04T03:00:00.000Z'),
  lines: [
    {
      id: 'line-1',
      lineOrder: 1,
      accountId: 'acc-1',
      fundId: 'fund-1',
      categoryId: null,
      debitCents: 150_000_50n,
      creditCents: 0n,
      memo: 'Debit line',
    },
    {
      id: 'line-2',
      lineOrder: 2,
      accountId: 'acc-2',
      fundId: 'fund-1',
      categoryId: null,
      debitCents: 0n,
      creditCents: 150_000_50n,
      memo: null,
    },
  ],
}

describe('JournalController', () => {
  it('maps paginated list, detail, manual post, opening balance, and reversal with WIB date conversion', async () => {
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_ENTRY],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const getExecute = vi.fn().mockResolvedValue(SAMPLE_ENTRY)
    const manualExecute = vi.fn().mockResolvedValue(SAMPLE_ENTRY)
    const openingExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_ENTRY,
      sourceType: 'OPENING_BALANCE',
    })
    const reverseExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_ENTRY,
      sourceType: 'REVERSAL',
      reversesEntryId: 'entry-1',
    })

    const controller = new JournalController(
      { execute: listExecute } as unknown as ListJournalsUseCase,
      { execute: getExecute } as unknown as GetJournalUseCase,
      { execute: manualExecute } as unknown as PostManualJournalUseCase,
      { execute: openingExecute } as unknown as PostOpeningBalanceUseCase,
      { execute: reverseExecute } as unknown as ReverseJournalUseCase,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const listed = await controller.list({
      page: 1,
      limit: 10,
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
      sortBy: 'entryDate',
      sortOrder: 'desc',
    })
    expect(listed.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 })
    expect(listed.data[0].entryDate).toBe('2026-12-04T00:00:00.000Z')
    expect(listed.data[0].lines[0].debit).toBe(150000.5)

    const detail = await controller.getById('entry-1')
    expect(detail.id).toBe('entry-1')
    expect(detail.lines[1].credit).toBe(150000.5)

    await controller.postManual(ACTOR, {
      entryDate: '2026-12-04T17:30:00.000Z',
      description: 'Penyesuaian WIB midnight rollover',
      lines: [
        { accountId: 'acc-1', fundId: 'fund-1', debit: 150000.5, credit: 0 },
        { accountId: 'acc-2', fundId: 'fund-1', debit: 0, credit: 150000.5 },
      ],
    })
    expect(manualExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        entryDate: new Date('2026-12-05T00:00:00.000Z'),
        actorId: ACTOR.id,
        lines: [
          expect.objectContaining({ debitCents: 150_000_50n, creditCents: 0n }),
          expect.objectContaining({ debitCents: 0n, creditCents: 150_000_50n }),
        ],
      }),
    )

    const opening = await controller.postOpeningBalance(ACTOR, {
      entryDate: '2026-12-01',
      description: 'Saldo awal',
      lines: [{ accountId: 'acc-1', fundId: 'fund-1', debit: 500000 }],
    })
    expect(opening.sourceType).toBe('OPENING_BALANCE')
    expect(openingExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        entryDate: new Date('2026-12-01T00:00:00.000Z'),
        lines: [
          expect.objectContaining({ debitCents: 500_000_00n, creditCents: 0n }),
        ],
      }),
    )

    const reversal = await controller.reverse(ACTOR, 'entry-1', {
      reason: 'Salah nominal',
      reversalDate: '2026-12-04',
    })
    expect(reversal.sourceType).toBe('REVERSAL')
    expect(reverseExecute).toHaveBeenCalledWith({
      journalEntryId: 'entry-1',
      reason: 'Salah nominal',
      reversalDate: new Date('2026-12-04T00:00:00.000Z'),
      actorId: ACTOR.id,
    })
  })
})
