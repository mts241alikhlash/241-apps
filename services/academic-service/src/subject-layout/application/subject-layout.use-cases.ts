import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'

export interface SubjectLayoutEntry {
  subjectId: string
  parentLabel: string | null
  sortOrder: number
}

@Injectable()
export class SubjectLayoutUseCases {
  constructor(private readonly prisma: PrismaService) {}

  async list(gradeId: string): Promise<SubjectLayoutEntry[]> {
    const rows = await this.prisma.gradeSubjectLayout.findMany({
      where: { gradeId },
      orderBy: { sortOrder: 'asc' },
    })
    return rows.map((row) => ({
      subjectId: row.subjectId,
      parentLabel: row.parentLabel,
      sortOrder: row.sortOrder,
    }))
  }

  async replace(
    gradeId: string,
    entries: SubjectLayoutEntry[],
  ): Promise<SubjectLayoutEntry[]> {
    const grade = await this.prisma.grade.findFirst({
      where: { id: gradeId, deletedAt: null },
      select: { id: true },
    })
    if (!grade) throw new NotFoundException('Tingkat tidak ditemukan')

    const subjectIds = [...new Set(entries.map((entry) => entry.subjectId))]
    if (subjectIds.length !== entries.length) {
      throw new BadRequestException('Mapel tidak boleh tercantum dua kali')
    }
    const known = await this.prisma.subject.count({
      where: { id: { in: subjectIds }, deletedAt: null },
    })
    if (known !== subjectIds.length) {
      throw new BadRequestException('Ada mapel yang tidak ditemukan')
    }

    await this.prisma.$transaction([
      this.prisma.gradeSubjectLayout.deleteMany({ where: { gradeId } }),
      this.prisma.gradeSubjectLayout.createMany({
        data: entries.map((entry) => ({
          gradeId,
          subjectId: entry.subjectId,
          parentLabel: entry.parentLabel?.trim() || null,
          sortOrder: entry.sortOrder,
        })),
      }),
    ])
    return this.list(gradeId)
  }
}
