import { BadRequestException, ForbiddenException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { LetterCategoryRecord } from '../../../../category/domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { CorrespondenceSettingRecord } from '../../../../setting/domain/entities/correspondence-setting.entity.js'
import type { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
import { buildEmployeeTableHtml } from '../../../../shared/domain/placeholder.policy.js'
import type { CorrespondenceSignerRecord } from '../../../../signer/domain/entities/correspondence-signer.entity.js'
import type { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import type { ILetterTemplateRepository } from '../../../../template/domain/repositories/letter-template.repository.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { CreateOutgoingLetterUseCase } from './create-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const SIGNER_ID = '33333333-3333-4333-8333-333333333333'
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
  id: CATEGORY_ID,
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
  id: SIGNER_ID,
  employeeId: null,
  userId: null,
  name: 'H. Ahmad',
  title: 'Kepala Madrasah',
  nip: '19750101',
  signatureStorageKey: 'correspondence/signatures/s-1.png',
  isDefault: true,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

const SETTING: CorrespondenceSettingRecord = {
  id: 'setting-1',
  key: 'default',
  institutionCode: 'PPI-MTs',
  defaultCity: 'Garut',
  arabicInstitutionName: 'Arab',
  institutionTitle: 'MTs 241',
  addressLines: 'Jl. Madrasah',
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

const schoolTime = new SchoolTimeService({
  getOrThrow: () => 'Asia/Jakarta',
} as never)

describe('CreateOutgoingLetterUseCase', () => {
  it('creates DRAFT with Asia/Jakarta letterYear, Hijri default, and sanitized HTML preserving employee tables', async () => {
    const create = vi.fn().mockImplementation((input) =>
      Promise.resolve({
        id: 'letter-1',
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
      } satisfies OutgoingLetterRecord),
    )

    const letters = { create } as unknown as IOutgoingLetterRepository
    const categories = {
      findById: vi.fn().mockResolvedValue(CATEGORY),
    } as unknown as ILetterCategoryRepository
    const templates = {
      findById: vi.fn(),
    } as unknown as ILetterTemplateRepository
    const settings = {
      findDefault: vi.fn().mockResolvedValue(SETTING),
    } as unknown as ICorrespondenceSettingRepository
    const signers = {
      findById: vi.fn().mockResolvedValue(SIGNER),
    } as unknown as ICorrespondenceSignerRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new CreateOutgoingLetterUseCase(
      letters,
      categories,
      templates,
      settings,
      signers,
      new HtmlSanitizerService(),
      schoolTime,
      audit,
    )

    const tableHtml = buildEmployeeTableHtml([
      { name: 'Ahmad & Budi', position: 'Guru', role: 'Ketua' },
    ])

    const created = await useCase.execute({
      caller: ACTOR_BASIC,
      categoryId: CATEGORY_ID,
      letterDate: '2025-12-31T18:00:00Z',
      subject: 'Surat Tugas Panitia',
      bodyHtml: `<p>Daftar:</p>${tableHtml}<script>alert(1)</script>`,
      appendixHtml: `${tableHtml}<img src=x onerror=alert(1)>`,
    })

    expect(created.letterYear).toBe(2026)
    expect(created.city).toBe('Garut')
    expect(created.hijriDateText).toMatch(/^\d{1,2} [A-Za-z' ]+ \d{4} H$/)
    expect(created.bodyHtml).toContain('<table><thead><tr><th>No</th>')
    expect(created.bodyHtml).toContain('Ahmad &amp; Budi')
    expect(created.bodyHtml).not.toContain('<script>')
    expect(created.bodyHtml).not.toContain('&lt;table&gt;')
    expect(created.appendixHtml).toContain('<table>')
    expect(created.appendixHtml).not.toContain('onerror')
  })

  it('throws 403 ForbiddenException when digital signature or stamp requested without sign-digital permission', async () => {
    const letters = {
      create: vi.fn(),
    } as unknown as IOutgoingLetterRepository
    const useCase = new CreateOutgoingLetterUseCase(
      letters,
      { findById: vi.fn() } as unknown as ILetterCategoryRepository,
      { findById: vi.fn() } as unknown as ILetterTemplateRepository,
      { findDefault: vi.fn() } as unknown as ICorrespondenceSettingRepository,
      { findById: vi.fn() } as unknown as ICorrespondenceSignerRepository,
      new HtmlSanitizerService(),
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        caller: ACTOR_BASIC,
        categoryId: CATEGORY_ID,
        subject: 'Tes',
        useDigitalSignature: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException)

    await expect(
      useCase.execute({
        caller: ACTOR_BASIC,
        categoryId: CATEGORY_ID,
        subject: 'Tes',
        useDigitalStamp: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException)
    expect(letters.create).not.toHaveBeenCalled()
  })

  it('issues atomically when issueImmediately is true and validates signer on COMPOSED', async () => {
    const createAndIssueInTransaction = vi.fn().mockImplementation((input) =>
      Promise.resolve({
        id: 'letter-issued-1',
        ...input,
        status: 'ISSUED',
        sequenceNumber: 7,
        letterNumber: '007/PPI-MTs/STug/XII/2026',
        archiveFileStorageKey: null,
        archiveFileOriginalName: null,
        archiveFileMimeType: null,
        archiveFileSizeBytes: null,
        voidedAt: null,
        voidedById: null,
        voidReason: null,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      }),
    )

    const letters = {
      createAndIssueInTransaction,
    } as unknown as IOutgoingLetterRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new CreateOutgoingLetterUseCase(
      letters,
      {
        findById: vi.fn().mockResolvedValue(CATEGORY),
      } as unknown as ILetterCategoryRepository,
      { findById: vi.fn() } as unknown as ILetterTemplateRepository,
      {
        findDefault: vi.fn().mockResolvedValue(null),
      } as unknown as ICorrespondenceSettingRepository,
      {
        findById: vi.fn().mockResolvedValue(SIGNER),
      } as unknown as ICorrespondenceSignerRepository,
      new HtmlSanitizerService(),
      schoolTime,
      audit,
    )

    await expect(
      useCase.execute({
        caller: ACTOR_SIGNER,
        categoryId: CATEGORY_ID,
        subject: 'Surat Tugas',
        mode: 'COMPOSED',
        issueImmediately: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    const issued = await useCase.execute({
      caller: ACTOR_SIGNER,
      categoryId: CATEGORY_ID,
      subject: 'Surat Tugas',
      mode: 'COMPOSED',
      signerId: SIGNER_ID,
      useDigitalSignature: true,
      issueImmediately: true,
    })

    expect(issued.status).toBe('ISSUED')
    expect(createAndIssueInTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        letterheadSnapshot: expect.objectContaining({
          institutionCode: 'PPI-MTs',
        }),
        signerSnapshot: {
          name: SIGNER.name,
          title: SIGNER.title,
          nip: SIGNER.nip,
          signatureStorageKey: SIGNER.signatureStorageKey,
        },
      }),
    )
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'correspondence-letters.issue' }),
    )
  })
})
