import { Injectable } from '@nestjs/common'
import type {
  HomeroomRecord,
  Prisma,
} from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  KENAIKAN_STATUSES,
  PREDICATE_LETTERS,
  type Extracurricular,
  type HomeroomRecordEntity,
  type KenaikanStatus,
  type PredicateLetter,
} from '../../../domain/homeroom-record.types.js'
import { IHomeroomRecordRepository } from '../../../domain/repositories/homeroom-record.repository.js'

function asPredicate(value: string | null): PredicateLetter | null {
  return PREDICATE_LETTERS.find((letter) => letter === value) ?? null
}

function asKenaikan(value: string | null): KenaikanStatus | null {
  return KENAIKAN_STATUSES.find((status) => status === value) ?? null
}

function parseExtracurriculars(value: unknown): Extracurricular[] {
  if (!Array.isArray(value)) return []
  return value.map((item: Record<string, unknown>) => ({
    name: typeof item.name === 'string' ? item.name : '',
    score: typeof item.score === 'number' ? item.score : null,
    predicate: asPredicate(
      typeof item.predicate === 'string' ? item.predicate : null,
    ),
  }))
}

function toEntity(row: HomeroomRecord): HomeroomRecordEntity {
  return {
    enrollmentId: row.enrollmentId,
    extracurriculars: parseExtracurriculars(row.extracurriculars),
    kelakuanIbadah: asPredicate(row.kelakuanIbadah),
    kelakuanAkhlaq: asPredicate(row.kelakuanAkhlaq),
    kerajinan: asPredicate(row.kerajinan),
    kedisiplinan: asPredicate(row.kedisiplinan),
    kerapihan: asPredicate(row.kerapihan),
    kebersihan: asPredicate(row.kebersihan),
    sakit: row.sakit,
    ijin: row.ijin,
    alpa: row.alpa,
    catatanWaliKelas: row.catatanWaliKelas,
    kenaikanStatus: asKenaikan(row.kenaikanStatus),
    kenaikanTarget: row.kenaikanTarget,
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
          kelakuanIbadah: record.kelakuanIbadah,
          kelakuanAkhlaq: record.kelakuanAkhlaq,
          kerajinan: record.kerajinan,
          kedisiplinan: record.kedisiplinan,
          kerapihan: record.kerapihan,
          kebersihan: record.kebersihan,
          sakit: record.sakit,
          ijin: record.ijin,
          alpa: record.alpa,
          catatanWaliKelas: record.catatanWaliKelas,
          kenaikanStatus: record.kenaikanStatus,
          kenaikanTarget: record.kenaikanTarget,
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
