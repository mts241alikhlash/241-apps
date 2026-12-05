import { NotFoundException } from '@nestjs/common'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import type { IJournalRepository } from '../../../domain/repositories/journal.repository.js'
import { GetJournalUseCase } from './get-journal.use-case.js'

const SAMPLE_ENTRY: JournalEntryRecord = {
  id: 'entry-1',
  entryNumber: 'JU-202612-0001',
  entryDate: new Date('2026-12-04T00:00:00.000Z'),
  description: 'Opening balance',
  sourceType: 'OPENING_BALANCE',
  sourceId: null,
  sourceRef: null,
  status: 'POSTED',
  reversesEntryId: null,
  reversedByEntryId: null,
  createdBy: 'actor-1',
  createdAt: new Date('2026-12-04T00:00:00.000Z'),
  lines: [
    {
      id: 'line-1',
      lineOrder: 1,
      accountId: 'acc-1',
      fundId: 'fund-1',
      categoryId: null,
      debitCents: 100_000_00n,
      creditCents: 0n,
      memo: null,
    },
    {
      id: 'line-2',
      lineOrder: 2,
      accountId: 'acc-2',
      fundId: 'fund-1',
      categoryId: null,
      debitCents: 0n,
      creditCents: 100_000_00n,
      memo: null,
    },
  ],
}

describe('GetJournalUseCase', () => {
  it('returns the journal entry when found', async () => {
    const repo: IJournalRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn().mockResolvedValue(SAMPLE_ENTRY),
    }
    const useCase = new GetJournalUseCase(repo)

    const found = await useCase.execute('entry-1')

    expect(found).toEqual(SAMPLE_ENTRY)
    expect(repo.findById).toHaveBeenCalledWith('entry-1')
  })

  it('throws NotFoundException when journal entry does not exist', async () => {
    const repo: IJournalRepository = {
      findPaginated: vi.fn(),
      findById: vi.fn().mockResolvedValue(null),
    }
    const useCase = new GetJournalUseCase(repo)

    await expect(useCase.execute('missing-id')).rejects.toThrow(
      NotFoundException,
    )
  })
})
