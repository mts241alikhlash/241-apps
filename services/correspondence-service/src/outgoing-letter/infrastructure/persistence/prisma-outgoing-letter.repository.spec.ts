import { ConflictException, NotFoundException } from '@nestjs/common'
import type { ILetterCategoryRepository } from '../../../category/domain/repositories/letter-category.repository.js'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import { PrismaOutgoingLetterRepository } from './prisma-outgoing-letter.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const LETTER_DATE = new Date('2026-11-11T00:00:00.000Z')
const LETTER_ID = '55555555-5555-4555-8555-555555555555'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

function p2025(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })
}

function makeOutgoingRow(
  overrides?: Partial<{
    status: 'DRAFT' | 'RESERVED' | 'ISSUED' | 'VOID'
    mode: 'COMPOSED' | 'EXTERNAL_UPLOAD' | 'RESERVED_ONLY'
    sequenceNumber: number | null
    letterNumber: string | null
  }>,
) {
  return {
    id: LETTER_ID,
    categoryId: CATEGORY_ID,
    templateId: null,
    mode: overrides?.mode ?? ('COMPOSED' as const),
    status: overrides?.status ?? ('DRAFT' as const),
    layoutType: 'FORMAL_LETTER' as const,
    letterYear: 2026,
    sequenceNumber:
      overrides && 'sequenceNumber' in overrides
        ? (overrides.sequenceNumber ?? null)
        : null,
    letterNumber:
      overrides && 'letterNumber' in overrides
        ? (overrides.letterNumber ?? null)
        : null,
    letterDate: LETTER_DATE,
    hijriDateText: '1 Jumadil Akhir 1448 H',
    city: 'Bandung',
    subject: 'Surat Tugas',
    recipientSummary: 'Ahmad',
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
    createdById: ACTOR_ID,
    updatedById: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  }
}

const SNAPSHOT = {
  institutionCode: 'PPI-MTs',
  defaultCity: 'Bandung',
  arabicInstitutionName: 'Arab',
  institutionTitle: 'MTs 241',
  addressLines: 'Bandung',
  phone: null,
  email: null,
  accreditationBar: null,
  logoStorageKey: null,
  stampStorageKey: null,
  basmalahStorageKey: null,
  closingMottoArabic: 'Motto',
}

describe('PrismaOutgoingLetterRepository', () => {
  it('filters deletedAt null and sorts with id tie-breaker on findPage', async () => {
    const findMany = vi.fn().mockResolvedValue([makeOutgoingRow()])
    const count = vi.fn().mockResolvedValue(1)

    const prisma = {
      outgoingLetter: { findMany, count },
    } as unknown as PrismaService
    const categories = {} as ILetterCategoryRepository

    const repo = new PrismaOutgoingLetterRepository(prisma, categories)
    const page = await repo.findPage({
      page: 2,
      limit: 15,
      year: 2026,
      categoryId: CATEGORY_ID,
      status: 'ISSUED',
      search: 'tugas',
      sortBy: 'letterNumber',
      sortOrder: 'asc',
    })

    expect(page.total).toBe(1)
    expect(page.page).toBe(2)
    expect(page.limit).toBe(15)
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          letterYear: 2026,
          categoryId: CATEGORY_ID,
          status: 'ISSUED',
          OR: expect.any(Array),
        }),
        orderBy: [{ letterNumber: 'asc' }, { id: 'asc' }],
        skip: 15,
        take: 15,
      }),
    )
    expect(count).toHaveBeenCalledWith({
      where: expect.objectContaining({ deletedAt: null }),
    })
  })

  it('allocates sequence atomically inside tx for reserveInTransaction and DRAFT issueInTransaction', async () => {
    const allocateNextSequence = vi
      .fn()
      .mockResolvedValueOnce(21)
      .mockResolvedValueOnce(22)
    const create = vi.fn().mockResolvedValue(
      makeOutgoingRow({
        status: 'RESERVED',
        mode: 'RESERVED_ONLY',
        sequenceNumber: 21,
        letterNumber: '021/PPI-MTs/STug/XI/2026',
      }),
    )
    const findFirst = vi.fn().mockResolvedValue(makeOutgoingRow())
    const update = vi.fn().mockResolvedValue(
      makeOutgoingRow({
        status: 'ISSUED',
        sequenceNumber: 22,
        letterNumber: '022/PPI-MTs/STug/XI/2026',
      }),
    )
    const executeRaw = vi.fn().mockResolvedValue(1)

    const tx = {
      $executeRaw: executeRaw,
      outgoingLetter: { create, findFirst, update },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService
    const categories = {
      allocateNextSequence,
    } as unknown as ILetterCategoryRepository

    const repo = new PrismaOutgoingLetterRepository(prisma, categories)

    const reserved = await repo.reserveInTransaction({
      categoryId: CATEGORY_ID,
      mode: 'RESERVED_ONLY',
      layoutType: 'FORMAL_LETTER',
      letterYear: 2026,
      letterDate: LETTER_DATE,
      hijriDateText: '1 Jumadil Akhir 1448 H',
      city: 'Bandung',
      subject: '',
      recipientSummary: null,
      notes: null,
      createdById: ACTOR_ID,
      numbering: {
        pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
        padding: 3,
        institutionCode: 'PPI-MTs',
        categoryCode: 'STug',
      },
    })

    expect(reserved.letterNumber).toBe('021/PPI-MTs/STug/XI/2026')
    expect(allocateNextSequence).toHaveBeenNthCalledWith(
      1,
      tx,
      CATEGORY_ID,
      2026,
    )

    const issued = await repo.issueInTransaction(LETTER_ID, {
      expectedUpdatedAt: NOW,
      subject: 'Surat Tugas',
      letterheadSnapshot: SNAPSHOT,
      signerSnapshot: null,
      issuedAt: NOW,
      issuedById: ACTOR_ID,
      numbering: {
        pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
        padding: 3,
        institutionCode: 'PPI-MTs',
        categoryCode: 'STug',
      },
    })

    expect(issued.status).toBe('ISSUED')
    expect(issued.letterNumber).toBe('022/PPI-MTs/STug/XI/2026')
    expect(allocateNextSequence).toHaveBeenNthCalledWith(
      2,
      tx,
      CATEGORY_ID,
      2026,
    )
    expect(executeRaw).toHaveBeenCalled()
  })

  it('preserves sequenceNumber and letterNumber without allocating when issuing RESERVED letter', async () => {
    const allocateNextSequence = vi.fn()
    const findFirst = vi.fn().mockResolvedValue(
      makeOutgoingRow({
        status: 'RESERVED',
        sequenceNumber: 15,
        letterNumber: '015/PPI-MTs/STug/XI/2026',
      }),
    )
    const update = vi.fn().mockResolvedValue(
      makeOutgoingRow({
        status: 'ISSUED',
        sequenceNumber: 15,
        letterNumber: '015/PPI-MTs/STug/XI/2026',
      }),
    )

    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      outgoingLetter: { findFirst, update },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService
    const categories = {
      allocateNextSequence,
    } as unknown as ILetterCategoryRepository

    const repo = new PrismaOutgoingLetterRepository(prisma, categories)

    const issued = await repo.issueInTransaction(LETTER_ID, {
      expectedUpdatedAt: NOW,
      subject: 'Surat Tugas',
      letterheadSnapshot: SNAPSHOT,
      signerSnapshot: null,
      issuedAt: NOW,
      issuedById: ACTOR_ID,
      numbering: {
        pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
        padding: 3,
        institutionCode: 'PPI-MTs',
        categoryCode: 'STug',
      },
    })

    expect(issued.sequenceNumber).toBe(15)
    expect(issued.letterNumber).toBe('015/PPI-MTs/STug/XI/2026')
    expect(allocateNextSequence).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'ISSUED',
          sequenceNumber: 15,
          letterNumber: '015/PPI-MTs/STug/XI/2026',
        }),
      }),
    )
  })

  it('enforces deletedAt null, maps P2025 to 404, and throws 409 on invalid status in tx', async () => {
    const findFirst = vi
      .fn()
      .mockResolvedValueOnce(makeOutgoingRow({ status: 'ISSUED' }))
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(makeOutgoingRow({ status: 'RESERVED' }))
    const update = vi.fn().mockRejectedValueOnce(p2025())

    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      outgoingLetter: { findFirst, update },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
      outgoingLetter: { update },
    } as unknown as PrismaService
    const categories = {
      allocateNextSequence: vi.fn(),
    } as unknown as ILetterCategoryRepository

    const repo = new PrismaOutgoingLetterRepository(prisma, categories)

    await expect(
      repo.issueInTransaction(LETTER_ID, {
        expectedUpdatedAt: NOW,
        subject: 'X',
        letterheadSnapshot: SNAPSHOT,
        signerSnapshot: null,
        issuedAt: NOW,
        issuedById: ACTOR_ID,
        numbering: {
          pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
          padding: 3,
          institutionCode: 'PPI-MTs',
          categoryCode: 'STug',
        },
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(repo.softDelete('missing', ACTOR_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
    await expect(repo.softDelete(LETTER_ID, ACTOR_ID)).rejects.toBeInstanceOf(
      ConflictException,
    )
    expect(categories.allocateNextSequence).not.toHaveBeenCalled()
  })

  it('rejects stale expectedUpdatedAt in issueInTransaction with 409 without allocating sequence or updating', async () => {
    const allocateNextSequence = vi.fn()
    const update = vi.fn()
    const tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      outgoingLetter: {
        findFirst: vi.fn().mockResolvedValue({
          ...makeOutgoingRow({ status: 'DRAFT' }),
          updatedAt: new Date('2026-12-07T00:05:00.000Z'),
        }),
        update,
      },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService
    const categories = {
      allocateNextSequence,
    } as unknown as ILetterCategoryRepository

    const repo = new PrismaOutgoingLetterRepository(prisma, categories)

    await expect(
      repo.issueInTransaction(LETTER_ID, {
        expectedUpdatedAt: NOW,
        subject: 'Surat Tugas',
        letterheadSnapshot: SNAPSHOT,
        signerSnapshot: null,
        issuedAt: NOW,
        issuedById: ACTOR_ID,
        numbering: {
          pattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
          padding: 3,
          institutionCode: 'PPI-MTs',
          categoryCode: 'STug',
        },
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    expect(allocateNextSequence).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })

  it('counts ISSUED, DRAFT, and RESERVED letters by year while excluding deleted rows', async () => {
    const groupBy = vi.fn().mockResolvedValue([
      { status: 'ISSUED', _count: { _all: 9 } },
      { status: 'DRAFT', _count: { _all: 4 } },
    ])
    const prisma = {
      outgoingLetter: { groupBy },
    } as unknown as PrismaService
    const categories = {} as ILetterCategoryRepository

    const repo = new PrismaOutgoingLetterRepository(prisma, categories)
    await expect(repo.countStatusByYear(2026)).resolves.toEqual({
      issued: 9,
      draft: 4,
      reserved: 0,
    })

    expect(groupBy).toHaveBeenCalledWith({
      by: ['status'],
      where: {
        deletedAt: null,
        letterYear: 2026,
        status: { in: ['ISSUED', 'DRAFT', 'RESERVED'] },
      },
      _count: { _all: true },
    })
  })
})
