import type { CreateOutgoingLetterUseCase } from '../../application/use-cases/create-outgoing-letter/create-outgoing-letter.use-case.js'
import type { DeleteOutgoingLetterUseCase } from '../../application/use-cases/delete-outgoing-letter/delete-outgoing-letter.use-case.js'
import type { DuplicateOutgoingLetterUseCase } from '../../application/use-cases/duplicate-outgoing-letter/duplicate-outgoing-letter.use-case.js'
import type { GetOutgoingLetterUseCase } from '../../application/use-cases/get-outgoing-letter/get-outgoing-letter.use-case.js'
import type { IssueOutgoingLetterUseCase } from '../../application/use-cases/issue-outgoing-letter/issue-outgoing-letter.use-case.js'
import type { ListOutgoingLettersUseCase } from '../../application/use-cases/list-outgoing-letters/list-outgoing-letters.use-case.js'
import type { ReserveOutgoingLetterUseCase } from '../../application/use-cases/reserve-outgoing-letter/reserve-outgoing-letter.use-case.js'
import type { UpdateOutgoingLetterUseCase } from '../../application/use-cases/update-outgoing-letter/update-outgoing-letter.use-case.js'
import type { VoidOutgoingLetterUseCase } from '../../application/use-cases/void-outgoing-letter/void-outgoing-letter.use-case.js'
import type { OutgoingLetterRecord } from '../../domain/entities/outgoing-letter.entity.js'
import { OutgoingLetterController } from './outgoing-letter.controller.js'

const ACTOR = {
  id: '11111111-1111-4111-8111-111111111111',
  permissions: ['correspondence-letters.sign-digital'],
}

const LETTER_ID = '55555555-5555-4555-8555-555555555555'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_LETTER: OutgoingLetterRecord = {
  id: LETTER_ID,
  categoryId: CATEGORY_ID,
  templateId: null,
  mode: 'COMPOSED',
  status: 'DRAFT',
  layoutType: 'FORMAL_LETTER',
  letterYear: 2026,
  sequenceNumber: null,
  letterNumber: null,
  letterDate: NOW,
  hijriDateText: '27 Jumadil Akhir 1448 H',
  city: 'Bandung',
  subject: 'Pemberitahuan Kegiatan',
  recipientSummary: 'Wali Santri',
  attachmentLabel: '-',
  showRecipientBlock: true,
  recipientHtml: '<p>Yth.</p>',
  showBasmalah: false,
  showHijriDate: true,
  showClosingMotto: true,
  bodyHtml: '<p>Isi</p>',
  decreeSections: null,
  hasAppendix: false,
  appendixTitle: null,
  appendixHtml: null,
  signerId: null,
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
  issuedAt: null,
  issuedById: null,
  voidedAt: null,
  voidedById: null,
  voidReason: null,
  notes: null,
  createdById: ACTOR.id,
  updatedById: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('OutgoingLetterController', () => {
  it('lists, gets, creates, reserves, updates, issues, voids, duplicates, deletes, and omits deletedAt', async () => {
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_LETTER)
    const issueExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_LETTER,
      status: 'ISSUED',
      letterNumber: '001/PPI-MTs/SPem/XII/2026',
    })
    const controller = new OutgoingLetterController(
      {
        execute: vi.fn().mockResolvedValue({
          data: [SAMPLE_LETTER],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
      } as unknown as ListOutgoingLettersUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as GetOutgoingLetterUseCase,
      {
        execute: createExecute,
      } as unknown as CreateOutgoingLetterUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          ...SAMPLE_LETTER,
          status: 'RESERVED',
          mode: 'RESERVED_ONLY',
          sequenceNumber: 1,
          letterNumber: '001/PPI-MTs/SPem/XII/2026',
        }),
      } as unknown as ReserveOutgoingLetterUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as UpdateOutgoingLetterUseCase,
      {
        execute: issueExecute,
      } as unknown as IssueOutgoingLetterUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          ...SAMPLE_LETTER,
          status: 'VOID',
          voidReason: 'Batal',
        }),
      } as unknown as VoidOutgoingLetterUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as DuplicateOutgoingLetterUseCase,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as DeleteOutgoingLetterUseCase,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data).toHaveLength(1)
    expect(listed.data[0]).not.toHaveProperty('deletedAt')
    expect(listed.meta.total).toBe(1)

    const got = await controller.findOne(LETTER_ID)
    expect(got.id).toBe(LETTER_ID)
    expect(got).not.toHaveProperty('deletedAt')

    const created = await controller.create(ACTOR, {
      categoryId: CATEGORY_ID,
      subject: 'Pemberitahuan Kegiatan',
    })
    expect(created.id).toBe(LETTER_ID)
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        caller: { id: ACTOR.id, permissions: ACTOR.permissions },
      }),
    )

    const reserved = await controller.reserve(ACTOR, {
      categoryId: CATEGORY_ID,
    })
    expect(reserved.status).toBe('RESERVED')

    const updated = await controller.update(ACTOR, LETTER_ID, {
      subject: 'Perihal Baru',
    })
    expect(updated.id).toBe(LETTER_ID)

    const issued = await controller.issue(ACTOR, LETTER_ID)
    expect(issued.status).toBe('ISSUED')
    expect(issueExecute).toHaveBeenCalledWith(LETTER_ID, {
      id: ACTOR.id,
      permissions: ACTOR.permissions,
    })

    const voided = await controller.void(ACTOR, LETTER_ID, {
      voidReason: 'Batal',
    })
    expect(voided.status).toBe('VOID')

    const duplicated = await controller.duplicate(ACTOR, LETTER_ID)
    expect(duplicated.status).toBe('DRAFT')

    await expect(controller.remove(ACTOR, LETTER_ID)).resolves.toBeUndefined()
  })
})
