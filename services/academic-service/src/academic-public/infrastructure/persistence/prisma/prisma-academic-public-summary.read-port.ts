import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  IAcademicPublicSummaryPort,
  type RawAcademicPublicSummary,
} from '../../../domain/repositories/academic-public-summary.port.js'

@Injectable()
export class PrismaAcademicPublicSummaryReadPort extends IAcademicPublicSummaryPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async getRawSummary(): Promise<RawAcademicPublicSummary> {
    const [activeYear, extracurriculars] = await Promise.all([
      this.prisma.academicYear.findFirst({
        where: { isActive: true, deletedAt: null },
        orderBy: { startYear: 'desc' },
        select: { id: true, name: true },
      }),
      this.prisma.extracurricular.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, description: true },
      }),
    ])

    if (!activeYear) {
      return {
        academicYear: null,
        activeCurricula: [],
        gradeAcademicYears: [],
        gradeSubjectLayouts: [],
        activeSubjects: [],
        classrooms: [],
        extracurriculars,
      }
    }

    const [activeCurricula, gradeAcademicYears, activeSubjects, classrooms] =
      await Promise.all([
        this.prisma.curricula.findMany({
          where: {
            academicYearId: activeYear.id,
            isActive: true,
            deletedAt: null,
          },
          orderBy: { name: 'asc' },
          select: { id: true, name: true },
        }),
        this.prisma.gradeAcademicYear.findMany({
          where: {
            academicYearId: activeYear.id,
            grade: { isActive: true, deletedAt: null },
          },
          orderBy: { grade: { level: 'asc' } },
          select: {
            grade: {
              select: { id: true, name: true, level: true },
            },
            curricula: {
              select: {
                id: true,
                name: true,
                isActive: true,
                deletedAt: true,
                curriculumSubjects: {
                  where: {
                    deletedAt: null,
                    subject: { deletedAt: null },
                  },
                  orderBy: { subject: { name: 'asc' } },
                  select: {
                    subjectId: true,
                    subject: {
                      select: { id: true, code: true, name: true },
                    },
                  },
                },
              },
            },
          },
        }),
        this.prisma.subject.findMany({
          where: { deletedAt: null },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true },
        }),
        this.prisma.classroom.findMany({
          where: {
            academicYearId: activeYear.id,
            isActive: true,
            deletedAt: null,
            grade: { isActive: true, deletedAt: null },
          },
          orderBy: [
            { grade: { level: 'asc' } },
            { code: 'asc' },
            { name: 'asc' },
          ],
          select: {
            id: true,
            code: true,
            name: true,
            grade: {
              select: { level: true, name: true },
            },
          },
        }),
      ])

    const gradeIds = gradeAcademicYears.map((row) => row.grade.id)
    const gradeSubjectLayouts =
      gradeIds.length === 0
        ? []
        : await this.prisma.gradeSubjectLayout.findMany({
            where: { gradeId: { in: gradeIds } },
            orderBy: [{ gradeId: 'asc' }, { sortOrder: 'asc' }],
            select: {
              gradeId: true,
              subjectId: true,
              parentLabel: true,
              sortOrder: true,
            },
          })

    return {
      academicYear: { id: activeYear.id, name: activeYear.name },
      activeCurricula,
      gradeAcademicYears: gradeAcademicYears.map((row) => ({
        grade: row.grade,
        curriculum: row.curricula,
      })),
      gradeSubjectLayouts,
      activeSubjects,
      classrooms: classrooms.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        gradeLevel: row.grade.level,
        gradeName: row.grade.name,
      })),
      extracurriculars,
    }
  }
}
