import { NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../../../core/database/prisma.service.js'
import { Prisma } from '../../../generated/prisma/client.js'
import { PrismaLetterTemplateRepository } from './prisma-letter-template.repository.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const TEMPLATE_ID = '33333333-3333-4333-8333-333333333333'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'

function p2025(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  })
}

function p2003(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Foreign key violation', {
    code: 'P2003',
    clientVersion: 'test',
  })
}

function makeTemplateRow() {
  return {
    id: TEMPLATE_ID,
    categoryId: CATEGORY_ID,
    name: 'Pemberitahuan',
    layoutType: 'FORMAL_LETTER' as const,
    entitySource: 'NONE' as const,
    defaultSubject: 'Perihal',
    defaultAttachmentLabel: '-',
    showRecipientBlock: true,
    defaultRecipientHtml: null,
    showBasmalah: false,
    showHijriDate: true,
    showClosingMotto: true,
    bodyHtml: '<p>Isi</p>',
    decreeSections: null,
    hasAppendix: false,
    appendixTitle: null,
    appendixHtml: null,
    isActive: true,
    createdById: null,
    updatedById: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  }
}

describe('PrismaLetterTemplateRepository', () => {
  it('filters deletedAt null on findAll, findById, update, and softDelete', async () => {
    const findMany = vi.fn().mockResolvedValue([makeTemplateRow()])
    const findFirst = vi.fn().mockResolvedValue(null)
    const update = vi
      .fn()
      .mockRejectedValueOnce(p2025())
      .mockRejectedValueOnce(p2003())
      .mockRejectedValueOnce(p2025())
    const create = vi.fn().mockRejectedValueOnce(p2003())

    const prisma = {
      letterTemplate: {
        findMany,
        findFirst,
        create,
        update,
      },
    } as unknown as PrismaService

    const repo = new PrismaLetterTemplateRepository(prisma)

    await repo.findAll({
      categoryId: CATEGORY_ID,
      layoutType: 'FORMAL_LETTER',
      search: 'pemberitahuan',
    })
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          isActive: true,
          categoryId: CATEGORY_ID,
          layoutType: 'FORMAL_LETTER',
        }),
      }),
    )

    await repo.findById(TEMPLATE_ID)
    expect(findFirst).toHaveBeenCalledWith({
      where: { id: TEMPLATE_ID, deletedAt: null },
    })

    await expect(
      repo.create({
        categoryId: CATEGORY_ID,
        name: 'X',
        layoutType: 'FORMAL_LETTER',
        entitySource: 'NONE',
        defaultSubject: 'S',
        defaultAttachmentLabel: '-',
        showRecipientBlock: true,
        defaultRecipientHtml: null,
        showBasmalah: false,
        showHijriDate: true,
        showClosingMotto: true,
        bodyHtml: '<p></p>',
        decreeSections: null,
        hasAppendix: false,
        appendixTitle: null,
        appendixHtml: null,
        isActive: true,
        createdById: null,
        updatedById: null,
      }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      repo.update('missing', { name: 'Baru' }),
    ).rejects.toBeInstanceOf(NotFoundException)
    expect(update).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { id: 'missing', deletedAt: null },
      }),
    )

    await expect(
      repo.update(TEMPLATE_ID, { categoryId: 'missing-cat' }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(repo.softDelete('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    )
    expect(update).toHaveBeenNthCalledWith(3, {
      where: { id: 'missing', deletedAt: null },
      data: { deletedAt: expect.any(Date), isActive: false },
    })
  })
})
