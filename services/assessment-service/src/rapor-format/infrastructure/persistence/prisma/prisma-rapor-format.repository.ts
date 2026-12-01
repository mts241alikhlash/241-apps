import { Injectable } from '@nestjs/common'
import type { Prisma } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { RAPOR_FORMAT_SETTINGS_KEY } from '../../../constants/rapor-format.constants.js'
import {
  type RaporFormatSettings,
  type ScaleBand,
} from '../../../domain/rapor-format.types.js'
import { IRaporFormatRepository } from '../../../domain/repositories/rapor-format.repository.js'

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
      printPlace: row.printPlace,
      printDate: row.printDate,
      subjectScale: row.subjectScale as unknown as ScaleBand[],
      conductScale: row.conductScale as unknown as ScaleBand[],
    }
  }

  async saveSettings(settings: RaporFormatSettings): Promise<void> {
    const values = {
      printPlace: settings.printPlace,
      printDate: settings.printDate,
      subjectScale: settings.subjectScale as unknown as Prisma.InputJsonValue,
      conductScale: settings.conductScale as unknown as Prisma.InputJsonValue,
    }
    await this.prisma.raporFormatSetting.upsert({
      where: { key: RAPOR_FORMAT_SETTINGS_KEY },
      create: { key: RAPOR_FORMAT_SETTINGS_KEY, ...values },
      update: values,
    })
  }
}
