import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'

export interface AchievementInput {
  enrollmentId: string
  semesterId: string
  name: string
  fieldId: string | null
  levelId: string | null
  rank: string | null
  achievedOn: string | null
}

export interface AchievementRow {
  id: string
  enrollmentId: string
  semesterId: string
  name: string
  fieldId: string | null
  fieldName: string | null
  levelId: string | null
  levelName: string | null
  rank: string | null
  achievedOn: string | null
}

const WITH_REFS = {
  field: { select: { name: true } },
  level: { select: { name: true } },
} as const

@Injectable()
export class AchievementUseCases {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    semesterId: string,
    enrollmentIds?: string[],
  ): Promise<AchievementRow[]> {
    const rows = await this.prisma.studentAchievement.findMany({
      where: {
        semesterId,
        deletedAt: null,
        ...(enrollmentIds && { enrollmentId: { in: enrollmentIds } }),
      },
      include: WITH_REFS,
      orderBy: [{ achievedOn: 'desc' }, { name: 'asc' }],
    })
    return rows.map((row) => ({
      id: row.id,
      enrollmentId: row.enrollmentId,
      semesterId: row.semesterId,
      name: row.name,
      fieldId: row.fieldId,
      fieldName: row.field?.name ?? null,
      levelId: row.levelId,
      levelName: row.level?.name ?? null,
      rank: row.rank,
      achievedOn: row.achievedOn?.toISOString().slice(0, 10) ?? null,
    }))
  }

  async create(input: AchievementInput): Promise<void> {
    const data = await this.dataOf(input)
    await this.prisma.studentAchievement.create({ data })
  }

  async update(id: string, input: AchievementInput): Promise<void> {
    await this.assertExists(id)
    const data = await this.dataOf(input)
    await this.prisma.studentAchievement.update({ where: { id }, data })
  }

  async remove(id: string): Promise<void> {
    await this.assertExists(id)
    await this.prisma.studentAchievement.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  }

  private async dataOf(input: AchievementInput) {
    const name = input.name.trim()
    if (!name) throw new BadRequestException('Nama prestasi wajib diisi')
    if (
      input.fieldId &&
      !(await this.prisma.competitionField.findFirst({
        where: { id: input.fieldId, deletedAt: null },
      }))
    ) {
      throw new BadRequestException('Bidang lomba tidak ditemukan')
    }
    if (
      input.levelId &&
      !(await this.prisma.competitionLevel.findFirst({
        where: { id: input.levelId, deletedAt: null },
      }))
    ) {
      throw new BadRequestException('Tingkat lomba tidak ditemukan')
    }
    return {
      enrollmentId: input.enrollmentId,
      semesterId: input.semesterId,
      name,
      fieldId: input.fieldId,
      levelId: input.levelId,
      rank: input.rank?.trim() || null,
      achievedOn: input.achievedOn ? new Date(input.achievedOn) : null,
    }
  }

  private async assertExists(id: string): Promise<void> {
    const found = await this.prisma.studentAchievement.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    })
    if (!found) throw new NotFoundException('Prestasi tidak ditemukan')
  }
}
