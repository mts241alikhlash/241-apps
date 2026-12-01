import { Injectable } from '@nestjs/common'
import type {
  HomeroomRecord,
  Prisma,
} from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  PROMOTION_STATUSES,
  PREDICATE_LETTERS,
  type Extracurricular,
  type HomeroomRecordEntity,
  type PromotionStatus,
  type PredicateLetter,
} from '../../../domain/homeroom-record.types.js'
import { IHomeroomRecordRepository } from '../../../domain/repositories/homeroom-record.repository.js'

function asPredicate(value: string | null): PredicateLetter | null {
  return PREDICATE_LETTERS.find((letter) => letter === value) ?? null
}

function asPromotion(value: string | null): PromotionStatus | null {
  return PROMOTION_STATUSES.find((status) => status === value) ?? null
}

function parseExtracurriculars(value: unknown): Extracurricular[] {
  if (!Array.isArray(value)) return []
  return value.map((item: Record<string, unknown>) => ({
    name: typeof item.name === 'string' ? item.name : '',
    score: typeof item.score === 'number' ? item.score : null,
    grade: asPredicate(typeof item.grade === 'string' ? item.grade : null),
    description: typeof item.description === 'string' ? item.description : null,
  }))
}

function toEntity(row: HomeroomRecord): HomeroomRecordEntity {
  return {
    enrollmentId: row.enrollmentId,
    extracurriculars: parseExtracurriculars(row.extracurriculars),
    worshipConduct: asPredicate(row.worshipConduct),
    moralConduct: asPredicate(row.moralConduct),
    diligence: asPredicate(row.diligence),
    discipline: asPredicate(row.discipline),
    neatness: asPredicate(row.neatness),
    cleanliness: asPredicate(row.cleanliness),
    sickDays: row.sickDays,
    excusedDays: row.excusedDays,
    absentDays: row.absentDays,
    homeroomNote: row.homeroomNote,
    cocurricularNote: row.cocurricularNote,
    parentNote: row.parentNote,
    promotionStatus: asPromotion(row.promotionStatus),
    promotionTarget: row.promotionTarget,
  }
}

@Injectable()
export class PrismaHomeroomRecordRepository extends IHomeroomRecordRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findByEnrollmentIds(
    enrollmentIds: string[],
  ): Promise<HomeroomRecordEntity[]> {
    const rows = await this.prisma.homeroomRecord.findMany({
      where: { enrollmentId: { in: enrollmentIds } },
    })
    return rows.map(toEntity)
  }

  async upsertMany(records: HomeroomRecordEntity[]): Promise<void> {
    await this.prisma.$transaction(
      records.map((record) => {
        const values = {
          extracurriculars:
            record.extracurriculars as unknown as Prisma.InputJsonValue,
          worshipConduct: record.worshipConduct,
          moralConduct: record.moralConduct,
          diligence: record.diligence,
          discipline: record.discipline,
          neatness: record.neatness,
          cleanliness: record.cleanliness,
          sickDays: record.sickDays,
          excusedDays: record.excusedDays,
          absentDays: record.absentDays,
          homeroomNote: record.homeroomNote,
          cocurricularNote: record.cocurricularNote ?? null,
          parentNote: record.parentNote ?? null,
          promotionStatus: record.promotionStatus,
          promotionTarget: record.promotionTarget,
        }
        return this.prisma.homeroomRecord.upsert({
          where: { enrollmentId: record.enrollmentId },
          create: { enrollmentId: record.enrollmentId, ...values },
          update: values,
        })
      }),
    )
  }
}
