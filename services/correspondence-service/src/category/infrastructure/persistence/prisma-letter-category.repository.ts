import { randomUUID } from 'node:crypto'
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { schoolYearMonth } from '@mts241alikhlash/nest-core/time'
import { PrismaService } from '../../../core/database/prisma.service.js'
import type { Prisma } from '../../../generated/prisma/client.js'
import type {
  LetterCategoryRecord,
  LetterCategoryWithSequenceRecord,
} from '../../domain/entities/letter-category.entity.js'
import {
  type CategorySequenceTx,
  type CreateLetterCategoryRepoInput,
  ILetterCategoryRepository,
  type UpdateLetterCategoryRepoInput,
} from '../../domain/repositories/letter-category.repository.js'
import {
  allocateCategorySequence,
  findMaxUsedSequenceWithClient,
  isPrismaKnownError,
  setCategorySequenceOffset,
} from './letter-category.writer.js'

const DEFAULT_TIME_ZONE = 'Asia/Jakarta'

@Injectable()
export class PrismaLetterCategoryRepository extends ILetterCategoryRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(
    year: number = schoolYearMonth(new Date(), DEFAULT_TIME_ZONE).year,
    includeInactive = false,
  ): Promise<LetterCategoryWithSequenceRecord[]> {
    const rows = await this.prisma.letterCategory.findMany({
      where: {
        deletedAt: null,
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        sequenceCounters: {
          where: { year },
          select: { lastNumber: true },
          take: 1,
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    })

    return rows.map(({ sequenceCounters, ...category }) => ({
      ...category,
      sequenceYear: year,
      lastNumber: sequenceCounters[0]?.lastNumber ?? 0,
    }))
  }

  async findById(id: string): Promise<LetterCategoryRecord | null> {
    return this.prisma.letterCategory.findFirst({
      where: { id, deletedAt: null },
    })
  }

  async findActiveByCode(code: string): Promise<LetterCategoryRecord | null> {
    return this.prisma.letterCategory.findFirst({
      where: { code, deletedAt: null },
    })
  }

  async create(
    input: CreateLetterCategoryRepoInput,
  ): Promise<LetterCategoryRecord> {
    try {
      return await this.prisma.letterCategory.create({
        data: { id: randomUUID(), ...input },
      })
    } catch (error: unknown) {
      if (isPrismaKnownError(error, 'P2002')) {
        throw new ConflictException(
          `Kode kategori "${input.code}" sudah digunakan`,
        )
      }
      throw error
    }
  }

  async update(
    id: string,
    input: UpdateLetterCategoryRepoInput,
  ): Promise<LetterCategoryRecord> {
    try {
      return await this.prisma.letterCategory.update({
        where: { id, deletedAt: null },
        data: {
          ...(input.name !== undefined && { name: input.name }),
          ...(input.code !== undefined && { code: input.code }),
          ...(input.defaultLayout !== undefined && {
            defaultLayout: input.defaultLayout,
          }),
          ...(input.numberPattern !== undefined && {
            numberPattern: input.numberPattern,
          }),
          ...(input.sequencePadding !== undefined && {
            sequencePadding: input.sequencePadding,
          }),
          ...(input.description !== undefined && {
            description: input.description,
          }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
          ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
        },
      })
    } catch (error: unknown) {
      if (isPrismaKnownError(error, 'P2025')) {
        throw new NotFoundException('Kategori surat tidak ditemukan')
      }
      if (isPrismaKnownError(error, 'P2002')) {
        throw new ConflictException('Kode kategori sudah digunakan')
      }
      throw error
    }
  }

  async softDelete(id: string): Promise<void> {
    try {
      await this.prisma.letterCategory.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), isActive: false },
      })
    } catch (error: unknown) {
      if (isPrismaKnownError(error, 'P2025')) {
        throw new NotFoundException('Kategori surat tidak ditemukan')
      }
      throw error
    }
  }

  allocateNextSequence(
    tx: CategorySequenceTx,
    categoryId: string,
    year: number,
  ): Promise<number> {
    return allocateCategorySequence(
      tx as unknown as Prisma.TransactionClient,
      categoryId,
      year,
    )
  }

  findMaxUsedSequence(categoryId: string, year: number): Promise<number> {
    return findMaxUsedSequenceWithClient(this.prisma, categoryId, year)
  }

  async setSequenceOffset(
    categoryId: string,
    year: number,
    lastNumber: number,
  ): Promise<number> {
    const record = await setCategorySequenceOffset(
      this.prisma,
      categoryId,
      year,
      lastNumber,
    )
    return record.lastNumber
  }
}
