import { Injectable } from '@nestjs/common'
import type { Prisma } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { RAPOR_FORMAT_SETTINGS_KEY } from '../../../constants/rapor-format.constants.js'
import {
  RAPOR_GROUP_CODES,
  type RaporFormatSettings,
  type RaporGroupCode,
  type ScaleBand,
  type SubjectLayoutEntry,
} from '../../../domain/rapor-format.types.js'
import { IRaporFormatRepository } from '../../../domain/repositories/rapor-format.repository.js'

function asGroupCode(value: string): RaporGroupCode {
  return RAPOR_GROUP_CODES.find((code) => code === value) ?? 'FLAGSHIP_PROGRAM'
}

@Injectable()
export class PrismaRaporFormatRepository extends IRaporFormatRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findSettings(): Promise<RaporFormatSettings | null> {
    const row = await this.prisma.raporFormatSetting.findUnique({
      where: { key: RAPOR_FORMAT_SETTINGS_KEY },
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

  async saveSettings(settings: RaporFormatSettings): Promise<void> {
    const values = {
      schoolAddress: settings.schoolAddress,
      principalName: settings.principalName,
      principalNiat: settings.principalNiat,
      homeroomName: settings.homeroomName,
      homeroomNiat: settings.homeroomNiat,
      subjectScale: settings.subjectScale as unknown as Prisma.InputJsonValue,
      conductScale: settings.conductScale as unknown as Prisma.InputJsonValue,
    }
    await this.prisma.raporFormatSetting.upsert({
      where: { key: RAPOR_FORMAT_SETTINGS_KEY },
      create: { key: RAPOR_FORMAT_SETTINGS_KEY, ...values },
      update: values,
    })
  }

  async findSubjectLayout(gradeId: string): Promise<SubjectLayoutEntry[]> {
    const rows = await this.prisma.raporFormatSubjectLayout.findMany({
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
      this.prisma.raporFormatSubjectLayout.deleteMany({ where: { gradeId } }),
      this.prisma.raporFormatSubjectLayout.createMany({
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
