import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import type { ILetterTemplateRepository } from '../../../../template/domain/repositories/letter-template.repository.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { UpdateOutgoingLetterUseCase } from './update-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const LETTER_DATE = new Date('2026-11-11T00:00:00.000Z')
const ACTOR_BASIC = {
  id: '11111111-1111-4111-8111-111111111111',
  permissions: ['correspondence-letters.update'],
}

function makeLetter(
  status: 'DRAFT' | 'RESERVED' | 'ISSUED' | 'VOID',
): OutgoingLetterRecord {
  return {
    id: 'letter-1',
    categoryId: 'cat-1',
    templateId: null,
    mode: status === 'RESERVED' ? 'RESERVED_ONLY' : 'COMPOSED',
    status,
    layoutType: 'FORMAL_LETTER',
    letterYear: 2026,
    sequenceNumber: status === 'DRAFT' ? null : 1,
    letterNumber: status === 'DRAFT' ? null : '001/PPI-MTs/SPem/XI/2026',
    letterDate: LETTER_DATE,
    hijriDateText: '1 Jumadil Akhir 1448 H',
    city: 'Bandung',
    subject: 'Perihal',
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
    issuedAt: status === 'ISSUED' ? NOW : null,
    issuedById: status === 'ISSUED' ? ACTOR_BASIC.id : null,
    voidedAt: status === 'VOID' ? NOW : null,
    voidedById: status === 'VOID' ? ACTOR_BASIC.id : null,
    voidReason: status === 'VOID' ? 'Batal' : null,
    notes: null,
    createdById: ACTOR_BASIC.id,
    updatedById: ACTOR_BASIC.id,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  }
}

const schoolTime = new SchoolTimeService({
  getOrThrow: () => 'Asia/Jakarta',
} as never)

describe('UpdateOutgoingLetterUseCase', () => {
  it('rejects updates with 409 on ISSUED and VOID letters', async () => {
    const findById = vi
      .fn()
      .mockResolvedValueOnce(makeLetter('ISSUED'))
      .mockResolvedValueOnce(makeLetter('VOID'))
    const update = vi.fn()

    const useCase = new UpdateOutgoingLetterUseCase(
      { findById, update } as unknown as IOutgoingLetterRepository,
      { findById: vi.fn() } as unknown as ILetterCategoryRepository,
      { findById: vi.fn() } as unknown as ILetterTemplateRepository,
      { findById: vi.fn() } as unknown as ICorrespondenceSignerRepository,
      new HtmlSanitizerService(),
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        subject: 'Ubah',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        subject: 'Ubah',
      }),
    ).rejects.toBeInstanceOf(ConflictException)
    expect(update).not.toHaveBeenCalled()
  })

  it('throws 403 when enabling digital signature or stamp without sign-digital permission', async () => {
    const useCase = new UpdateOutgoingLetterUseCase(
      {
        findById: vi.fn().mockResolvedValue(makeLetter('DRAFT')),
        update: vi.fn(),
      } as unknown as IOutgoingLetterRepository,
      { findById: vi.fn() } as unknown as ILetterCategoryRepository,
      { findById: vi.fn() } as unknown as ILetterTemplateRepository,
      { findById: vi.fn() } as unknown as ICorrespondenceSignerRepository,
      new HtmlSanitizerService(),
      schoolTime,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        useDigitalSignature: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException)

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        useDigitalStamp: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException)
  })

  it('rejects changing category or letter year on RESERVED letters with 409 and sanitizes HTML on DRAFT', async () => {
    const update = vi
      .fn()
      .mockImplementation((_id, input) =>
        Promise.resolve({ ...makeLetter('DRAFT'), ...input }),
      )

    const useCase = new UpdateOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(makeLetter('RESERVED'))
          .mockResolvedValueOnce(makeLetter('RESERVED'))
          .mockResolvedValueOnce(makeLetter('DRAFT')),
        update,
      } as unknown as IOutgoingLetterRepository,
      { findById: vi.fn() } as unknown as ILetterCategoryRepository,
      { findById: vi.fn() } as unknown as ILetterTemplateRepository,
      { findById: vi.fn() } as unknown as ICorrespondenceSignerRepository,
      new HtmlSanitizerService(),
      schoolTime,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        categoryId: 'cat-2',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        letterDate: '2027-01-05',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    const updated = await useCase.execute({
      id: 'letter-1',
      caller: ACTOR_BASIC,
      bodyHtml:
        '<table><tbody><tr><td>A</td></tr></tbody></table><script>x</script>',
    })

    expect(updated.bodyHtml).toContain('<table>')
    expect(updated.bodyHtml).not.toContain('<script>')
  })

  it('rejects switching COMPOSED or EXTERNAL_UPLOAD draft to RESERVED_ONLY while preserving existing RESERVED_ONLY', async () => {
    const update = vi
      .fn()
      .mockImplementation((_id, input) =>
        Promise.resolve({ ...makeLetter('RESERVED'), ...input }),
      )

    const useCase = new UpdateOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce({
            ...makeLetter('DRAFT'),
            mode: 'COMPOSED',
          })
          .mockResolvedValueOnce({
            ...makeLetter('DRAFT'),
            mode: 'EXTERNAL_UPLOAD',
          })
          .mockResolvedValueOnce({
            ...makeLetter('RESERVED'),
            mode: 'RESERVED_ONLY',
          }),
        update,
      } as unknown as IOutgoingLetterRepository,
      { findById: vi.fn() } as unknown as ILetterCategoryRepository,
      { findById: vi.fn() } as unknown as ILetterTemplateRepository,
      { findById: vi.fn() } as unknown as ICorrespondenceSignerRepository,
      new HtmlSanitizerService(),
      schoolTime,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        mode: 'RESERVED_ONLY',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      useCase.execute({
        id: 'letter-1',
        caller: ACTOR_BASIC,
        mode: 'RESERVED_ONLY',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    expect(update).not.toHaveBeenCalled()

    const preserved = await useCase.execute({
      id: 'letter-1',
      caller: ACTOR_BASIC,
      mode: 'RESERVED_ONLY',
      notes: 'Catatan reservasi',
    })
    expect(preserved.mode).toBe('RESERVED_ONLY')
    expect(update).toHaveBeenCalledTimes(1)
  })
})
