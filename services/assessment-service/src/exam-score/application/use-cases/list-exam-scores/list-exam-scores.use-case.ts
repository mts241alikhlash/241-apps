import { Injectable, Logger } from '@nestjs/common'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { PaginatedResult } from '@mts241alikhlash/nest-core/domain'
import type { ExamScore } from '../../../domain/entities/exam-score.entity.js'
import { IExamScoreRepository } from '../../../domain/repositories/exam-score.repository.js'

const READ_ALL = 'exam-scores.read-all'

export interface ExamScoreReader {
  id: string
  roles: string[]
  permissions: string[]
}

export interface ExamScoreRow extends ExamScore {
  classroomName: string | null
  studentGender: string | null
}

@Injectable()
export class ListExamScoresUseCase {
  private readonly logger = new Logger(ListExamScoresUseCase.name)

  constructor(
    private readonly scores: IExamScoreRepository,
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly academic: IAcademicLookupPort,
    private readonly enrollments: IEnrollmentLookupPort,
  ) {}

  async execute(
    user: ExamScoreReader,
    query: {
      page: number
      limit: number
      semesterId?: string
      gradeId?: string
      classroomId?: string
      subjectId?: string
    },
  ): Promise<PaginatedResult<ExamScoreRow>> {
    const all = user.permissions.includes(READ_ALL)
    let semesterId = query.semesterId
    let pairs: { subjectId: string; classroomId: string }[] | null = null

    if (!all) {
      semesterId ??= (await this.academic.findActiveSemester())?.id
      const employeeId = await this.employees.findEmployeeIdByUserId(user.id)
      pairs =
        employeeId === null || semesterId === undefined
          ? []
          : (
              await this.academic.listTeachingAssignmentsByEmployee(
                employeeId,
                semesterId,
              )
            ).map((row) => ({
              subjectId: row.subjectId,
              classroomId: row.classroomId,
            }))
    }

    const page = await this.scores.findPage({
      page: query.page,
      limit: query.limit,
      semesterId,
      gradeId: query.gradeId,
      classroomId: query.classroomId,
      subjectId: query.subjectId,
      pairs,
    })

    const names = await this.classroomNames(
      page.data.map((row) => row.classroomId),
    )
    const genders = await this.genders(page.data.map((row) => row.enrollmentId))
    return {
      ...page,
      data: page.data.map((row) => ({
        ...row,
        classroomName: names.get(row.classroomId) ?? null,
        studentGender: genders.get(row.enrollmentId) ?? null,
      })),
    }
  }

  private async classroomNames(ids: string[]): Promise<Map<string, string>> {
    if (ids.length === 0) return new Map()
    try {
      const rooms = await this.academic.listClassrooms([...new Set(ids)])
      return new Map(
        rooms.map((room) => [room.id, room.name ?? room.code ?? '']),
      )
    } catch (error) {
      this.logger.warn(`Classroom names unavailable: ${String(error)}`)
      return new Map()
    }
  }

  private async genders(ids: string[]): Promise<Map<string, string | null>> {
    if (ids.length === 0) return new Map()
    try {
      const rows = await this.enrollments.listByIds([...new Set(ids)])
      return new Map(rows.map((row) => [row.id, row.studentGender ?? null]))
    } catch (error) {
      this.logger.warn(`Student genders unavailable: ${String(error)}`)
      return new Map()
    }
  }
}
