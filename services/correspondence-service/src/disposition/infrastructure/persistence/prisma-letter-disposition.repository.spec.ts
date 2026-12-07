import { NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import { PrismaLetterDispositionRepository } from './prisma-letter-disposition.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const LETTER_DATE = new Date('2026-12-01T00:00:00.000Z')
const RECEIVED_DATE = new Date('2026-12-02T00:00:00.000Z')
const DUE_DATE = new Date('2026-12-10T00:00:00.000Z')
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const ASSIGNEE_ID = '22222222-2222-4222-8222-222222222222'
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

function p2025(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })
}

function makeDispositionRow(
  overrides?: Partial<{
    status: 'PENDING' | 'IN_PROGRESS' | 'DONE'
    completedAt: Date | null
    completionNote: string | null
    updatedById: string | null
  }>,
) {
  return {
    id: DISPOSITION_ID,
    incomingLetterId: LETTER_ID,
    assigneeUserId: ASSIGNEE_ID,
    assigneeNameSnapshot: 'Ahmad Fauzi',
    assigneePositionSnapshot: 'Wakamad Kurikulum',
    instruction: 'Mohon hadiri rapat koordinasi',
    dueDate: DUE_DATE,
    status: overrides?.status ?? ('PENDING' as const),
    completionNote:
      overrides && 'completionNote' in overrides
        ? (overrides.completionNote ?? null)
        : null,
    assignedById: ACTOR_ID,
    updatedById:
      overrides && 'updatedById' in overrides
        ? (overrides.updatedById ?? null)
        : null,
    completedAt:
      overrides && 'completedAt' in overrides
        ? (overrides.completedAt ?? null)
        : null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  }
}

function makeIncomingLetterSummary() {
  return {
    id: LETTER_ID,
    agendaYear: 2026,
    agendaNumber: 12,
    originLetterNumber: '012/DISDIK/2026',
    letterDate: LETTER_DATE,
    receivedDate: RECEIVED_DATE,
    senderName: 'Dinas Pendidikan',
    subject: 'Undangan Rapat Kurikulum',
    urgency: 'IMPORTANT' as const,
    summary: 'Mohon hadir tepat waktu',
    fileStorageKey: 'correspondence/incoming/file-12.pdf',
    fileOriginalName: 'undangan.pdf',
    fileMimeType: 'application/pdf',
    fileSizeBytes: 2048,
  }
}

describe('PrismaLetterDispositionRepository', () => {
  it('filters active disposition and parent incomingLetter on findById', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      ...makeDispositionRow(),
      incomingLetter: makeIncomingLetterSummary(),
    })

    const prisma = {
      letterDisposition: { findFirst },
    } as unknown as PrismaService

    const repo = new PrismaLetterDispositionRepository(prisma)
    const found = await repo.findById(DISPOSITION_ID)

    expect(found?.id).toBe(DISPOSITION_ID)
    expect(found?.incomingLetter.subject).toBe('Undangan Rapat Kurikulum')
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: DISPOSITION_ID,
        deletedAt: null,
        incomingLetter: { deletedAt: null },
      },
      include: {
        incomingLetter: {
          select: {
            id: true,
            agendaYear: true,
            agendaNumber: true,
            originLetterNumber: true,
            letterDate: true,
            receivedDate: true,
            senderName: true,
            subject: true,
            urgency: true,
            summary: true,
            fileStorageKey: true,
            fileOriginalName: true,
            fileMimeType: true,
            fileSizeBytes: true,
          },
        },
      },
    })
  })

  it('filters assigneeUserId, deletedAt null, status, search, and orders by createdAt desc, id asc on findPageByAssignee', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        ...makeDispositionRow(),
        incomingLetter: makeIncomingLetterSummary(),
      },
    ])
    const count = vi.fn().mockResolvedValue(1)

    const prisma = {
      letterDisposition: { findMany, count },
    } as unknown as PrismaService

    const repo = new PrismaLetterDispositionRepository(prisma)
    const page = await repo.findPageByAssignee(ASSIGNEE_ID, {
      page: 2,
      limit: 10,
      status: 'IN_PROGRESS',
      search: '12',
    })

    expect(page.total).toBe(1)
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          assigneeUserId: ASSIGNEE_ID,
          deletedAt: null,
          status: 'IN_PROGRESS',
          incomingLetter: { deletedAt: null },
          OR: expect.arrayContaining([
            { instruction: { contains: '12', mode: 'insensitive' } },
            {
              incomingLetter: {
                subject: { contains: '12', mode: 'insensitive' },
              },
            },
            {
              incomingLetter: {
                senderName: { contains: '12', mode: 'insensitive' },
              },
            },
            {
              incomingLetter: {
                originLetterNumber: { contains: '12', mode: 'insensitive' },
              },
            },
            { incomingLetter: { agendaNumber: 12 } },
          ]),
        }),
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: 10,
        take: 10,
      }),
    )
  })

  it('verifies active parent incomingLetter inside transaction on create and throws NotFoundException when missing', async () => {
    const findIncoming = vi
      .fn()
      .mockResolvedValueOnce({ id: LETTER_ID })
      .mockResolvedValueOnce(null)
    const create = vi.fn().mockResolvedValue(makeDispositionRow())

    const tx = {
      incomingLetter: { findFirst: findIncoming },
      letterDisposition: { create },
    }
    const prisma = {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    } as unknown as PrismaService

    const repo = new PrismaLetterDispositionRepository(prisma)
    const created = await repo.create({
      incomingLetterId: LETTER_ID,
      assigneeUserId: ASSIGNEE_ID,
      assigneeNameSnapshot: 'Ahmad Fauzi',
      assigneePositionSnapshot: 'Wakamad Kurikulum',
      instruction: 'Mohon hadiri rapat koordinasi',
      dueDate: DUE_DATE,
      assignedById: ACTOR_ID,
      updatedById: null,
    })

    expect(created.status).toBe('PENDING')
    expect(findIncoming).toHaveBeenCalledWith({
      where: { id: LETTER_ID, deletedAt: null },
      select: { id: true },
    })

    await expect(
      repo.create({
        incomingLetterId: 'missing-letter',
        assigneeUserId: ASSIGNEE_ID,
        assigneeNameSnapshot: 'Ahmad Fauzi',
        assigneePositionSnapshot: null,
        instruction: 'Mohon hadiri',
        dueDate: null,
        assignedById: ACTOR_ID,
        updatedById: null,
      }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })

  it('filters deletedAt null and active parent on update and softDelete, maps P2025 to 404, and counts pending/in-progress by year', async () => {
    const update = vi
      .fn()
      .mockResolvedValueOnce(
        makeDispositionRow({
          status: 'DONE',
          completedAt: NOW,
          updatedById: ACTOR_ID,
        }),
      )
      .mockRejectedValueOnce(p2025())
      .mockResolvedValueOnce(makeDispositionRow())
      .mockRejectedValueOnce(p2025())
    const count = vi.fn().mockResolvedValue(4)

    const prisma = {
      letterDisposition: { update, count },
    } as unknown as PrismaService

    const repo = new PrismaLetterDispositionRepository(prisma)

    const updated = await repo.update(DISPOSITION_ID, {
      status: 'DONE',
      completedAt: NOW,
      updatedById: ACTOR_ID,
    })
    expect(updated.status).toBe('DONE')
    expect(update).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          id: DISPOSITION_ID,
          deletedAt: null,
          incomingLetter: { deletedAt: null },
        },
        data: expect.objectContaining({
          status: 'DONE',
          completedAt: NOW,
          updatedById: ACTOR_ID,
        }),
      }),
    )

    await expect(
      repo.update('missing-id', { status: 'DONE', updatedById: ACTOR_ID }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await repo.softDelete(DISPOSITION_ID, ACTOR_ID)
    expect(update).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        where: {
          id: DISPOSITION_ID,
          deletedAt: null,
          incomingLetter: { deletedAt: null },
        },
        data: expect.objectContaining({
          updatedById: ACTOR_ID,
        }),
      }),
    )

    await expect(
      repo.softDelete('missing-id', ACTOR_ID),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(repo.countPendingByYear(2026)).resolves.toBe(4)
    expect(count).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        status: { in: ['PENDING', 'IN_PROGRESS'] },
        incomingLetter: {
          deletedAt: null,
          agendaYear: 2026,
        },
      },
    })
  })
})
