import { ConflictException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import { PrismaIncomingLetterRepository } from './prisma-incoming-letter.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const LETTER_DATE = new Date('2026-12-01T00:00:00.000Z')
const RECEIVED_DATE = new Date('2026-12-02T00:00:00.000Z')
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

function p2025(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })
}

function makeIncomingRow(
  overrides?: Partial<{
    agendaYear: number
    agendaNumber: number
    fileStorageKey: string | null
    dispositions: unknown[]
  }>,
) {
  return {
    id: LETTER_ID,
    agendaYear: overrides?.agendaYear ?? 2026,
    agendaNumber: overrides?.agendaNumber ?? 1,
    originLetterNumber: '001/EXT/2026',
    letterDate: LETTER_DATE,
    receivedDate: RECEIVED_DATE,
    senderName: 'Dinas Pendidikan',
    subject: 'Undangan Rapat',
    urgency: 'NORMAL' as const,
    summary: null,
    fileStorageKey:
      overrides && 'fileStorageKey' in overrides
        ? (overrides.fileStorageKey ?? null)
        : null,
    fileOriginalName: null,
    fileMimeType: null,
    fileSizeBytes: null,
    createdById: ACTOR_ID,
    updatedById: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    dispositions: overrides?.dispositions ?? [],
  }
}

describe('PrismaIncomingLetterRepository', () => {
  it('filters deletedAt null, dispositionStatus, search, and sorts with id tie-breaker on findPage', async () => {
    const findMany = vi.fn().mockResolvedValue([makeIncomingRow()])
    const count = vi.fn().mockResolvedValue(1)

    const prisma = {
      incomingLetter: { findMany, count },
    } as unknown as PrismaService

    const repo = new PrismaIncomingLetterRepository(prisma)

    const nonePage = await repo.findPage({
      page: 2,
      limit: 15,
      year: 2026,
      urgency: 'URGENT',
      dispositionStatus: 'NONE',
      search: '12',
      sortBy: 'agendaNumber',
      sortOrder: 'asc',
    })

    expect(nonePage.total).toBe(1)
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          agendaYear: 2026,
          urgency: 'URGENT',
          dispositions: { none: { deletedAt: null } },
          OR: expect.arrayContaining([
            { senderName: { contains: '12', mode: 'insensitive' } },
            { originLetterNumber: { contains: '12', mode: 'insensitive' } },
            { subject: { contains: '12', mode: 'insensitive' } },
            { agendaNumber: 12 },
          ]),
        }),
        include: {
          dispositions: {
            where: { deletedAt: null },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
        orderBy: [
          { agendaYear: 'asc' },
          { agendaNumber: 'asc' },
          { id: 'asc' },
        ],
        skip: 15,
        take: 15,
      }),
    )

    await repo.findPage({
      page: 1,
      limit: 10,
      dispositionStatus: 'PENDING',
      sortBy: 'receivedDate',
      sortOrder: 'desc',
    })

    expect(findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          dispositions: { some: { deletedAt: null, status: 'PENDING' } },
        }),
        orderBy: [{ receivedDate: 'desc' }, { id: 'desc' }],
      }),
    )
  })

  it('allocates agendaNumber atomically inside transaction via $queryRaw on createWithAgendaNumber', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ last_number: 7 }])
    const create = vi
      .fn()
      .mockResolvedValue(makeIncomingRow({ agendaYear: 2026, agendaNumber: 7 }))

    const tx = {
      $queryRaw: queryRaw,
      incomingLetter: { create },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService

    const repo = new PrismaIncomingLetterRepository(prisma)
    const created = await repo.createWithAgendaNumber({
      agendaYear: 2026,
      originLetterNumber: '001/EXT/2026',
      letterDate: LETTER_DATE,
      receivedDate: RECEIVED_DATE,
      senderName: 'Dinas Pendidikan',
      subject: 'Undangan Rapat',
      urgency: 'NORMAL',
      summary: null,
      createdById: ACTOR_ID,
      updatedById: ACTOR_ID,
    })

    expect(created.agendaNumber).toBe(7)
    expect(created.dispositions).toEqual([])
    expect(queryRaw).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          agendaYear: 2026,
          agendaNumber: 7,
        }),
      }),
    )
  })

  it('enforces deletedAt null, maps P2025 to 404, tracks previousStorageKey on setFile, and cascades softDelete', async () => {
    const findFirst = vi
      .fn()
      .mockResolvedValueOnce({
        fileStorageKey: 'correspondence/incoming/old.pdf',
      })
      .mockResolvedValueOnce(null)
    const update = vi
      .fn()
      .mockResolvedValueOnce(
        makeIncomingRow({ fileStorageKey: 'correspondence/incoming/new.pdf' }),
      )
      .mockRejectedValueOnce(p2025())
      .mockResolvedValueOnce(makeIncomingRow())
      .mockRejectedValueOnce(p2025())
    const updateMany = vi.fn().mockResolvedValue({ count: 2 })

    const tx = {
      incomingLetter: { findFirst, update },
      letterDisposition: { updateMany },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
      incomingLetter: {
        update,
        findFirst: vi.fn().mockResolvedValue(null),
        count: vi.fn().mockResolvedValue(5),
      },
    } as unknown as PrismaService

    const repo = new PrismaIncomingLetterRepository(prisma)

    const fileRes = await repo.setFile(LETTER_ID, {
      storageKey: 'correspondence/incoming/new.pdf',
      originalName: 'new.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 120,
      updatedById: ACTOR_ID,
    })
    expect(fileRes.previousStorageKey).toBe('correspondence/incoming/old.pdf')
    expect(fileRes.letter.fileStorageKey).toBe(
      'correspondence/incoming/new.pdf',
    )

    await expect(
      repo.setFile('missing-id', {
        storageKey: 'k',
        originalName: 'n.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 10,
        updatedById: ACTOR_ID,
      }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      repo.update('missing-id', { subject: 'Baru', updatedById: ACTOR_ID }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await repo.softDelete(LETTER_ID, ACTOR_ID)
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: LETTER_ID, deletedAt: null },
        data: expect.objectContaining({ updatedById: ACTOR_ID }),
      }),
    )
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { incomingLetterId: LETTER_ID, deletedAt: null },
      }),
    )

    await expect(
      repo.softDelete('missing-id', ACTOR_ID),
    ).rejects.toBeInstanceOf(NotFoundException)
    await expect(repo.countByYear(2026)).resolves.toBe(5)
  })

  it('maps P2002 on duplicate agenda number to ConflictException', async () => {
    const p2002 = new Prisma.PrismaClientKnownRequestError('Unique violation', {
      code: 'P2002',
      clientVersion: 'test',
    })
    const prisma = {
      $transaction: vi.fn().mockRejectedValue(p2002),
    } as unknown as PrismaService

    const repo = new PrismaIncomingLetterRepository(prisma)

    await expect(
      repo.createWithAgendaNumber({
        agendaYear: 2026,
        originLetterNumber: '001/EXT/2026',
        letterDate: LETTER_DATE,
        receivedDate: RECEIVED_DATE,
        senderName: 'Dinas',
        subject: 'Subjek',
        urgency: 'NORMAL',
        summary: null,
        createdById: ACTOR_ID,
        updatedById: ACTOR_ID,
      }),
    ).rejects.toBeInstanceOf(ConflictException)
  })
})
