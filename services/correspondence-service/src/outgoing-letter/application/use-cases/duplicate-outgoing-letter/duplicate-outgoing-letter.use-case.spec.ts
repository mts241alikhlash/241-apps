import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { DuplicateOutgoingLetterUseCase } from './duplicate-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const OLD_DATE = new Date('2025-11-11T00:00:00.000Z')
const ACTOR_BASIC = {
  id: 'user-2',
  permissions: ['correspondence-letters.create'],
}

const SOURCE_ISSUED: OutgoingLetterRecord = {
  id: 'letter-1',
  categoryId: 'cat-1',
  templateId: 'tpl-1',
  mode: 'COMPOSED',
  status: 'ISSUED',
  layoutType: 'DECREE',
  letterYear: 2025,
  sequenceNumber: 22,
  letterNumber: '022/PPI-MTs/SKep/XI/2025',
  letterDate: OLD_DATE,
  hijriDateText: '20 Jumadil Awal 1447 H',
  city: 'Bandung',
  subject: 'SK Panitia',
  recipientSummary: 'Panitia',
  attachmentLabel: '1 berkas',
  showRecipientBlock: false,
  recipientHtml: null,
  showBasmalah: true,
  showHijriDate: true,
  showClosingMotto: false,
  bodyHtml: '<p></p>',
  decreeSections: {
    headerTitle: 'SURAT KEPUTUSAN',
    aboutTitle: 'PANITIA',
    considering: ['A'],
    recalling: ['B'],
    noticing: [],
    decisions: [{ ordinal: 'KESATU', content: 'Menetapkan.' }],
    copies: ['Arsip'],
  },
  hasAppendix: true,
  appendixTitle: 'Susunan',
  appendixHtml: '<table></table>',
  signerId: 'signer-1',
  useDigitalSignature: true,
  useDigitalStamp: true,
  subjectEntityType: 'EMPLOYEES_MULTI',
  subjectEntityId: null,
  letterheadSnapshot: {
    institutionCode: 'PPI-MTs',
    defaultCity: 'Bandung',
    arabicInstitutionName: 'Arab',
    institutionTitle: 'MTs 241',
    addressLines: 'Bandung',
    phone: null,
    email: null,
    accreditationBar: null,
    logoStorageKey: 'correspondence/assets/logo.png',
    stampStorageKey: 'correspondence/assets/stamp.png',
    basmalahStorageKey: null,
    closingMottoArabic: 'Motto',
  },
  signerSnapshot: {
    name: 'H. Ahmad',
    title: 'Kepala',
    nip: '1975',
    signatureStorageKey: 'correspondence/signatures/s.png',
  },
  archiveFileStorageKey: 'correspondence/outgoing/letter-1.pdf',
  archiveFileOriginalName: 'sk.pdf',
  archiveFileMimeType: 'application/pdf',
  archiveFileSizeBytes: 1024,
  issuedAt: OLD_DATE,
  issuedById: 'user-1',
  voidedAt: null,
  voidedById: null,
  voidReason: null,
  notes: 'Catatan',
  createdById: 'user-1',
  updatedById: 'user-1',
  createdAt: OLD_DATE,
  updatedAt: OLD_DATE,
  deletedAt: null,
}

const schoolTime = new SchoolTimeService({
  getOrThrow: () => 'Asia/Jakarta',
} as never)

describe('DuplicateOutgoingLetterUseCase', () => {
  it('duplicates into a fresh DRAFT without numbering, snapshots, archive file, or issued/voided fields', async () => {
    const create = vi.fn().mockImplementation((input) =>
      Promise.resolve({
        id: 'letter-copy-1',
        ...input,
        status: 'DRAFT',
        sequenceNumber: null,
        letterNumber: null,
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
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      }),
    )
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new DuplicateOutgoingLetterUseCase(
      {
        findById: vi.fn().mockResolvedValue(SOURCE_ISSUED),
        create,
      } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue({ id: 'cat-1' }),
      } as unknown as ILetterCategoryRepository,
      schoolTime,
      audit,
    )

    const duplicated = await useCase.execute('letter-1', ACTOR_BASIC)

    expect(duplicated.status).toBe('DRAFT')
    expect(duplicated.sequenceNumber).toBeNull()
    expect(duplicated.letterNumber).toBeNull()
    expect(duplicated.letterheadSnapshot).toBeNull()
    expect(duplicated.signerSnapshot).toBeNull()
    expect(duplicated.archiveFileStorageKey).toBeNull()
    expect(duplicated.issuedAt).toBeNull()
    expect(duplicated.voidedAt).toBeNull()
    expect(duplicated.subject).toBe('SK Panitia')
    expect(duplicated.useDigitalSignature).toBe(false)
    expect(duplicated.useDigitalStamp).toBe(false)
    expect(duplicated.decreeSections?.headerTitle).toBe('SURAT KEPUTUSAN')
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-letters.duplicate',
        resourceId: 'letter-copy-1',
      }),
    )
  })
})
