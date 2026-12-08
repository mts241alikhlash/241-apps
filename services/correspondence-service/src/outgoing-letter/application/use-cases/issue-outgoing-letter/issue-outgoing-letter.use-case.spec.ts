import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterCategoryRecord } from '../../../../category/domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { CorrespondenceSettingRecord } from '../../../../setting/domain/entities/correspondence-setting.entity.js'
import type { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
import type { CorrespondenceSignerRecord } from '../../../../signer/domain/entities/correspondence-signer.entity.js'
import type { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { IssueOutgoingLetterUseCase } from './issue-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_BASIC = {
  id: '11111111-1111-4111-8111-111111111111',
  permissions: ['correspondence-letters.create'],
}
const ACTOR_SIGNER = {
  id: '11111111-1111-4111-8111-111111111111',
  permissions: [
    'correspondence-letters.create',
    'correspondence-letters.sign-digital',
  ],
}

const CATEGORY: LetterCategoryRecord = {
  id: 'cat-1',
  name: 'Tugas',
  code: 'STug',
  defaultLayout: 'FORMAL_LETTER',
  numberPattern: null,
  sequencePadding: 3,
  description: null,
  isActive: true,
  sortOrder: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

const SIGNER: CorrespondenceSignerRecord = {
  id: 'signer-1',
  employeeId: null,
  userId: null,
  name: 'H. Ahmad',
  title: 'Kepala Madrasah',
  nip: '1975',
  signatureStorageKey: 'correspondence/signatures/s-1.png',
  isDefault: true,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

const SETTING: CorrespondenceSettingRecord = {
  id: 'set-1',
  key: 'default',
  institutionCode: 'PPI-MTs',
  defaultCity: 'Bandung',
  arabicInstitutionName: 'Arab',
  institutionTitle: 'MTs 241',
  addressLines: 'Bandung',
  phone: null,
  email: null,
  accreditationBar: null,
  logoStorageKey: 'correspondence/assets/logo-1.png',
  stampStorageKey: 'correspondence/assets/stamp-1.png',
  basmalahStorageKey: null,
  closingMottoArabic: 'Motto',
  defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
  updatedById: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function makeLetter(
  overrides?: Partial<OutgoingLetterRecord>,
): OutgoingLetterRecord {
  return {
    id: 'letter-1',
    categoryId: 'cat-1',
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
    subject: 'Surat Tugas',
    recipientSummary: null,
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
    issuedAt: null,
    issuedById: null,
    voidedAt: null,
    voidedById: null,
    voidReason: null,
    notes: null,
    createdById: ACTOR_BASIC.id,
    updatedById: ACTOR_BASIC.id,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

describe('IssueOutgoingLetterUseCase', () => {
  it('issues DRAFT with captured snapshots and logs audit, and preserves RESERVED number', async () => {
    const draft = makeLetter({ status: 'DRAFT' })
    const reserved = makeLetter({
      status: 'RESERVED',
      mode: 'EXTERNAL_UPLOAD',
      signerId: null,
      sequenceNumber: 14,
      letterNumber: '014/PPI-MTs/STug/XII/2026',
    })
    const issueInTransaction = vi
      .fn()
      .mockResolvedValueOnce({
        ...draft,
        status: 'ISSUED',
        sequenceNumber: 15,
        letterNumber: '015/PPI-MTs/STug/XII/2026',
      })
      .mockResolvedValueOnce({
        ...reserved,
        status: 'ISSUED',
        sequenceNumber: 14,
        letterNumber: '014/PPI-MTs/STug/XII/2026',
      })
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new IssueOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(draft)
          .mockResolvedValueOnce(reserved),
        issueInTransaction,
      } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue(CATEGORY),
      } as unknown as ILetterCategoryRepository,
      {
        findDefault: vi.fn().mockResolvedValue(SETTING),
      } as unknown as ICorrespondenceSettingRepository,
      {
        findById: vi.fn().mockResolvedValue(SIGNER),
      } as unknown as ICorrespondenceSignerRepository,
      audit,
    )

    const issuedDraft = await useCase.execute('letter-1', ACTOR_BASIC)
    expect(issuedDraft.status).toBe('ISSUED')
    expect(issueInTransaction).toHaveBeenNthCalledWith(
      1,
      'letter-1',
      expect.objectContaining({
        expectedUpdatedAt: draft.updatedAt,
        letterheadSnapshot: expect.objectContaining({
          logoStorageKey: 'correspondence/assets/logo-1.png',
          stampStorageKey: 'correspondence/assets/stamp-1.png',
        }),
        signerSnapshot: {
          name: 'H. Ahmad',
          title: 'Kepala Madrasah',
          nip: '1975',
          signatureStorageKey: 'correspondence/signatures/s-1.png',
        },
      }),
    )

    const issuedReserved = await useCase.execute('letter-1', ACTOR_BASIC)
    expect(issuedReserved.sequenceNumber).toBe(14)
    expect(issuedReserved.letterNumber).toBe('014/PPI-MTs/STug/XII/2026')
    expect(issueInTransaction).toHaveBeenNthCalledWith(
      2,
      'letter-1',
      expect.objectContaining({
        expectedUpdatedAt: reserved.updatedAt,
        signerSnapshot: null,
      }),
    )
    expect(audit.execute).toHaveBeenCalledTimes(2)
  })

  it('rejects RESERVED_ONLY placeholders with BadRequestException while allowing RESERVED letters updated to COMPOSED or EXTERNAL_UPLOAD', async () => {
    const reservedOnly = makeLetter({
      status: 'RESERVED',
      mode: 'RESERVED_ONLY',
      subject: '',
      signerId: null,
    })
    const reservedComposed = makeLetter({
      status: 'RESERVED',
      mode: 'COMPOSED',
      subject: 'Surat Reservasi Tertulis',
      signerId: 'signer-1',
      sequenceNumber: 15,
      letterNumber: '015/PPI-MTs/STug/XII/2026',
    })
    const reservedExternal = makeLetter({
      status: 'RESERVED',
      mode: 'EXTERNAL_UPLOAD',
      subject: 'Surat Reservasi Eksternal',
      signerId: null,
      sequenceNumber: 16,
      letterNumber: '016/PPI-MTs/STug/XII/2026',
    })

    const issueInTransaction = vi
      .fn()
      .mockResolvedValueOnce({
        ...reservedComposed,
        status: 'ISSUED',
      })
      .mockResolvedValueOnce({
        ...reservedExternal,
        status: 'ISSUED',
      })
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new IssueOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(reservedOnly)
          .mockResolvedValueOnce(reservedComposed)
          .mockResolvedValueOnce(reservedExternal),
        issueInTransaction,
      } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue(CATEGORY),
      } as unknown as ILetterCategoryRepository,
      {
        findDefault: vi.fn().mockResolvedValue(SETTING),
      } as unknown as ICorrespondenceSettingRepository,
      {
        findById: vi.fn().mockResolvedValue(SIGNER),
      } as unknown as ICorrespondenceSignerRepository,
      audit,
    )

    await expect(useCase.execute('letter-1', ACTOR_BASIC)).rejects.toThrow(
      'Surat reservasi nomor harus dilengkapi sebagai surat tertulis atau arsip eksternal sebelum diterbitkan',
    )
    expect(issueInTransaction).not.toHaveBeenCalled()
    expect(audit.execute).not.toHaveBeenCalled()

    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).resolves.toMatchObject({
      status: 'ISSUED',
      sequenceNumber: 15,
      letterNumber: '015/PPI-MTs/STug/XII/2026',
    })
    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).resolves.toMatchObject({
      status: 'ISSUED',
      sequenceNumber: 16,
      letterNumber: '016/PPI-MTs/STug/XII/2026',
    })
    expect(issueInTransaction).toHaveBeenCalledTimes(2)
    expect(audit.execute).toHaveBeenCalledTimes(2)
  })

  it('rejects ISSUED or VOID with 409, missing sign-digital with 403, and invalid subject/signer/decree with 400', async () => {
    const useCase = new IssueOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(makeLetter({ status: 'ISSUED' }))
          .mockResolvedValueOnce(makeLetter({ status: 'VOID' }))
          .mockResolvedValueOnce(
            makeLetter({ status: 'DRAFT', useDigitalSignature: true }),
          )
          .mockResolvedValueOnce(
            makeLetter({ status: 'RESERVED', subject: '  ' }),
          )
          .mockResolvedValueOnce(
            makeLetter({ status: 'DRAFT', mode: 'COMPOSED', signerId: null }),
          )
          .mockResolvedValueOnce(
            makeLetter({
              status: 'DRAFT',
              layoutType: 'DECREE',
              decreeSections: null,
            }),
          )
          .mockResolvedValueOnce(
            makeLetter({ status: 'DRAFT', useDigitalStamp: true }),
          ),
        issueInTransaction: vi
          .fn()
          .mockResolvedValue(
            makeLetter({ status: 'ISSUED', useDigitalStamp: true }),
          ),
      } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue(CATEGORY),
      } as unknown as ILetterCategoryRepository,
      {
        findDefault: vi.fn().mockResolvedValue(null),
      } as unknown as ICorrespondenceSettingRepository,
      {
        findById: vi.fn().mockResolvedValue(SIGNER),
      } as unknown as ICorrespondenceSignerRepository,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(ConflictException)
    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(ConflictException)
    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(ForbiddenException)
    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(BadRequestException)
    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(BadRequestException)
    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(BadRequestException)
    await expect(
      useCase.execute('letter-1', ACTOR_SIGNER),
    ).resolves.toMatchObject({
      status: 'ISSUED',
    })
  })

  it('propagates 409 ConflictException without writing audit log when concurrent update invalidates expectedUpdatedAt', async () => {
    const audit = {
      execute: vi.fn(),
    } as unknown as CreateAuditLogUseCase
    const useCase = new IssueOutgoingLetterUseCase(
      {
        findById: vi.fn().mockResolvedValue(makeLetter()),
        issueInTransaction: vi
          .fn()
          .mockRejectedValue(new ConflictException('Data surat berubah')),
      } as unknown as IOutgoingLetterRepository,
      {
        findById: vi.fn().mockResolvedValue(CATEGORY),
      } as unknown as ILetterCategoryRepository,
      {
        findDefault: vi.fn().mockResolvedValue(SETTING),
      } as unknown as ICorrespondenceSettingRepository,
      {
        findById: vi.fn().mockResolvedValue(SIGNER),
      } as unknown as ICorrespondenceSignerRepository,
      audit,
    )

    await expect(
      useCase.execute('letter-1', ACTOR_BASIC),
    ).rejects.toBeInstanceOf(ConflictException)
    expect(audit.execute).not.toHaveBeenCalled()
  })
})
