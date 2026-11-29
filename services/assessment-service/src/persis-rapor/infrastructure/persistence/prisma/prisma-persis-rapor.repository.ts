import { Injectable } from '@nestjs/common'
import type { Prisma } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { PERSIS_RAPOR_SETTINGS_KEY } from '../../../constants/persis-rapor.constants.js'
import {
  RAPOR_GROUP_CODES,
  type PersisRaporSettings,
  type RaporGroupCode,
  type ScaleBand,
  type SubjectLayoutEntry,
} from '../../../domain/persis-rapor.types.js'
import { IPersisRaporRepository } from '../../../domain/repositories/persis-rapor.repository.js'

function asGroupCode(value: string): RaporGroupCode {
  return RAPOR_GROUP_CODES.find((code) => code === value) ?? 'FLAGSHIP_PROGRAM'
}

@Injectable()
export class PrismaPersisRaporRepository extends IPersisRaporRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findSettings(): Promise<PersisRaporSettings | null> {
    const row = await this.prisma.persisRaporSetting.findUnique({
      where: { key: PERSIS_RAPOR_SETTINGS_KEY },
    })
    if (!row) return null
    return {
      schoolAddress: row.schoolAddress,
      principalName: row.principalName,
      principalNiat: row.principalNiat,
      homeroomName: row.homeroomName,
      homeroomNiat: row.homeroomNiat,
      subjectScale: row.subjectScale as unknown as ScaleBand[],
      conductScale: row.conductScale as unknown as ScaleBand[],
    }
  }

  async saveSettings(settings: PersisRaporSettings): Promise<void> {
    const values = {
      schoolAddress: settings.schoolAddress,
      principalName: settings.principalName,
      principalNiat: settings.principalNiat,
      homeroomName: settings.homeroomName,
      homeroomNiat: settings.homeroomNiat,
      subjectScale: settings.subjectScale as unknown as Prisma.InputJsonValue,
      conductScale: settings.conductScale as unknown as Prisma.InputJsonValue,
    }
    await this.prisma.persisRaporSetting.upsert({
      where: { key: PERSIS_RAPOR_SETTINGS_KEY },
      create: { key: PERSIS_RAPOR_SETTINGS_KEY, ...values },
      update: values,
    })
  }

  async findSubjectLayout(gradeId: string): Promise<SubjectLayoutEntry[]> {
    const rows = await this.prisma.persisRaporSubjectLayout.findMany({
      where: { gradeId },
      orderBy: { sortOrder: 'asc' },
    })
    return rows.map((row) => ({
      subjectId: row.subjectId,
      groupCode: asGroupCode(row.groupCode),
      parentLabel: row.parentLabel,
      sortOrder: row.sortOrder,
    }))
  }

  async replaceSubjectLayout(
    gradeId: string,
    entries: SubjectLayoutEntry[],
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.persisRaporSubjectLayout.deleteMany({ where: { gradeId } }),
      this.prisma.persisRaporSubjectLayout.createMany({
        data: entries.map((entry) => ({
          gradeId,
          subjectId: entry.subjectId,
          groupCode: entry.groupCode,
          parentLabel: entry.parentLabel,
          sortOrder: entry.sortOrder,
        })),
      }),
    ])
  }
}
