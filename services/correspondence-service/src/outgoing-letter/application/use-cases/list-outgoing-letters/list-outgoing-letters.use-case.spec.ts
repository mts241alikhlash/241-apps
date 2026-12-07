import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { ListOutgoingLettersUseCase } from './list-outgoing-letters.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE: OutgoingLetterRecord = {
  id: 'letter-1',
  categoryId: 'cat-1',
  templateId: null,
  mode: 'COMPOSED',
  status: 'ISSUED',
  layoutType: 'FORMAL_LETTER',
  letterYear: 2026,
  sequenceNumber: 1,
  letterNumber: '001/PPI-MTs/SPem/XII/2026',
  letterDate: NOW,
  hijriDateText: '27 Jumadil Akhir 1448 H',
  city: 'Bandung',
  subject: 'Pemberitahuan',
  recipientSummary: 'Wali Santri',
  attachmentLabel: '-',
  showRecipientBlock: true,
  recipientHtml: null,
  showBasmalah: false,
  showHijriDate: true,
  showClosingMotto: true,
  bodyHtml: '<p>Isi</p>',
  decreeSections: null,
  hasAppendix: false,
  appendixTitle: null,
  appendixHtml: null,
  signerId: 'signer-1',
  useDigitalSignature: false,
  useDigitalStamp: false,
  subjectEntityType: null,
  subjectEntityId: null,
  letterheadSnapshot: null,
  signerSnapshot: null,
  archiveFileStorageKey: null,
  archiveFileOriginalName: null,
  archiveFileMimeType: null,
  archiveFileSizeBytes: null,
  issuedAt: NOW,
  issuedById: 'user-1',
  voidedAt: null,
  voidedById: null,
  voidReason: null,
  notes: null,
  createdById: 'user-1',
  updatedById: 'user-1',
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('ListOutgoingLettersUseCase', () => {
  it('forwards filters, defaults sort and computes pagination totalPages', async () => {
    const findPage = vi.fn().mockResolvedValue({
      data: [SAMPLE],
      total: 25,
      page: 2,
      limit: 10,
    })
    const repo = { findPage } as unknown as IOutgoingLetterRepository
    const useCase = new ListOutgoingLettersUseCase(repo)

    const result = await useCase.execute({
      page: 2,
      limit: 10,
      year: 2026,
      categoryId: 'cat-1',
      status: 'ISSUED',
      search: 'pemberitahuan',
      sortBy: 'letterNumber',
      sortOrder: 'asc',
    })

    expect(findPage).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      year: 2026,
      categoryId: 'cat-1',
      status: 'ISSUED',
      search: 'pemberitahuan',
      sortBy: 'letterNumber',
      sortOrder: 'asc',
    })
    expect(result.data).toHaveLength(1)
    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    })
  })
})
