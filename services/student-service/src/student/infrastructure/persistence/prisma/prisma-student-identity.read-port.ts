import { Injectable } from '@nestjs/common'
import { StudentStatus } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  IStudentIdentityReadPort,
  StudentBiodataRow,
  type StudentPublicSummary,
  StudentRefRow,
} from '../../../domain/repositories/student-identity-read.port.js'

@Injectable()
export class PrismaStudentIdentityReadPort extends IStudentIdentityReadPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findStudentIdByUserId(userId: string): Promise<string | null> {
    const student = await this.prisma.student.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true },
    })
    return student?.id ?? null
  }

  async listBiodataByIds(ids: string[]): Promise<StudentBiodataRow[]> {
    if (ids.length === 0) return []
    const rows = await this.prisma.student.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: {
        id: true,
        userId: true,
        childOrder: true,
        familyStatus: true,
        previousSchoolName: true,
        admittedAt: true,
        admittedGradeId: true,
        parents: {
          where: { deletedAt: null },
          select: {
            relation: true,
            isPrimary: true,
            parent: { select: { name: true, occupationId: true } },
          },
        },
      },
    })
    return rows.map(({ parents, ...student }) => ({
      ...student,
      parents: parents.map((link) => ({
        relation: link.relation,
        isPrimary: link.isPrimary,
        name: link.parent.name,
        occupationId: link.parent.occupationId,
      })),
    }))
  }

  async listRefsByIds(ids: string[]): Promise<StudentRefRow[]> {
    if (ids.length === 0) return []
    return this.prisma.student.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true, userId: true, nis: true, gradeId: true },
    })
  }

  async countPublicSummary(): Promise<StudentPublicSummary> {
    const [activeStudentCount, graduatedStudentCount] = await Promise.all([
      this.prisma.student.count({
        where: { status: StudentStatus.ACTIVE, deletedAt: null },
      }),
      this.prisma.student.count({
        where: { status: StudentStatus.GRADUATED, deletedAt: null },
      }),
    ])

    return { activeStudentCount, graduatedStudentCount }
  }
}
