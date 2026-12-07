import { randomUUID } from 'node:crypto'
import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../../core/database/prisma.service.js'
import {
  type LetterTemplate,
  Prisma,
} from '../../../generated/prisma/client.js'
import type { DecreeSections } from '../../../shared/domain/decree-sections.policy.js'
import type { LetterTemplateRecord } from '../../domain/entities/letter-template.entity.js'
import {
  type CreateLetterTemplateRepoInput,
  type FindLetterTemplatesFilter,
  ILetterTemplateRepository,
  type UpdateLetterTemplateRepoInput,
} from '../../domain/repositories/letter-template.repository.js'

function isPrismaKnownError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  )
}

function toJsonColumnInput(
  value: DecreeSections | null,
): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return value ?? Prisma.DbNull
}

function mapTemplateRow(row: LetterTemplate): LetterTemplateRecord {
  return {
    ...row,
    decreeSections:
      row.decreeSections === null
        ? null
        : (row.decreeSections as unknown as DecreeSections),
  }
}

@Injectable()
export class PrismaLetterTemplateRepository extends ILetterTemplateRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(
    filter?: FindLetterTemplatesFilter,
  ): Promise<LetterTemplateRecord[]> {
    const search = filter?.search?.trim()
    const rows = await this.prisma.letterTemplate.findMany({
      where: {
        deletedAt: null,
        ...(filter?.includeInactive ? {} : { isActive: true }),
        ...(filter?.categoryId && { categoryId: filter.categoryId }),
        ...(filter?.layoutType && { layoutType: filter.layoutType }),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { defaultSubject: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    })
    return rows.map(mapTemplateRow)
  }

  async findById(id: string): Promise<LetterTemplateRecord | null> {
    const row = await this.prisma.letterTemplate.findFirst({
      where: { id, deletedAt: null },
    })
    return row ? mapTemplateRow(row) : null
  }

  async create(
    input: CreateLetterTemplateRepoInput,
  ): Promise<LetterTemplateRecord> {
    try {
      const row = await this.prisma.letterTemplate.create({
        data: {
          id: randomUUID(),
          categoryId: input.categoryId,
          name: input.name,
          layoutType: input.layoutType,
          entitySource: input.entitySource,
          defaultSubject: input.defaultSubject,
          defaultAttachmentLabel: input.defaultAttachmentLabel,
          showRecipientBlock: input.showRecipientBlock,
          defaultRecipientHtml: input.defaultRecipientHtml,
          showBasmalah: input.showBasmalah,
          showHijriDate: input.showHijriDate,
          showClosingMotto: input.showClosingMotto,
          bodyHtml: input.bodyHtml,
          decreeSections: toJsonColumnInput(input.decreeSections),
          hasAppendix: input.hasAppendix,
          appendixTitle: input.appendixTitle,
          appendixHtml: input.appendixHtml,
          isActive: input.isActive,
          createdById: input.createdById,
          updatedById: input.updatedById,
        },
      })
      return mapTemplateRow(row)
    } catch (error: unknown) {
      if (isPrismaKnownError(error, 'P2003')) {
        throw new NotFoundException('Kategori surat tidak ditemukan')
      }
      throw error
    }
  }

  async update(
    id: string,
    input: UpdateLetterTemplateRepoInput,
  ): Promise<LetterTemplateRecord> {
    try {
      const row = await this.prisma.letterTemplate.update({
        where: { id, deletedAt: null },
        data: {
          ...(input.categoryId !== undefined && {
            categoryId: input.categoryId,
          }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.layoutType !== undefined && {
            layoutType: input.layoutType,
          }),
          ...(input.entitySource !== undefined && {
            entitySource: input.entitySource,
          }),
          ...(input.defaultSubject !== undefined && {
            defaultSubject: input.defaultSubject,
          }),
          ...(input.defaultAttachmentLabel !== undefined && {
            defaultAttachmentLabel: input.defaultAttachmentLabel,
          }),
          ...(input.showRecipientBlock !== undefined && {
            showRecipientBlock: input.showRecipientBlock,
          }),
          ...(input.defaultRecipientHtml !== undefined && {
            defaultRecipientHtml: input.defaultRecipientHtml,
          }),
          ...(input.showBasmalah !== undefined && {
            showBasmalah: input.showBasmalah,
          }),
          ...(input.showHijriDate !== undefined && {
            showHijriDate: input.showHijriDate,
          }),
          ...(input.showClosingMotto !== undefined && {
            showClosingMotto: input.showClosingMotto,
          }),
          ...(input.bodyHtml !== undefined && { bodyHtml: input.bodyHtml }),
          ...(input.decreeSections !== undefined && {
            decreeSections: toJsonColumnInput(input.decreeSections),
          }),
          ...(input.hasAppendix !== undefined && {
            hasAppendix: input.hasAppendix,
          }),
          ...(input.appendixTitle !== undefined && {
            appendixTitle: input.appendixTitle,
          }),
          ...(input.appendixHtml !== undefined && {
            appendixHtml: input.appendixHtml,
          }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
          ...(input.updatedById !== undefined && {
            updatedById: input.updatedById,
          }),
        },
      })
      return mapTemplateRow(row)
    } catch (error: unknown) {
      if (isPrismaKnownError(error, 'P2025')) {
        throw new NotFoundException('Template surat tidak ditemukan')
      }
      if (isPrismaKnownError(error, 'P2003')) {
        throw new NotFoundException('Kategori surat tidak ditemukan')
      }
      throw error
    }
  }

  async softDelete(id: string): Promise<void> {
    try {
      await this.prisma.letterTemplate.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), isActive: false },
      })
    } catch (error: unknown) {
      if (isPrismaKnownError(error, 'P2025')) {
        throw new NotFoundException('Template surat tidak ditemukan')
      }
      throw error
    }
  }
}
