import { Injectable, Logger } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IProfileBatchPort } from '../../../../platform/profile-batch/profile-batch.port.js'
import { IStudentDirectoryPort } from '../../../../platform/student-directory/student-directory.port.js'
import {
  DEFAULT_LOOKUP_LIMIT,
  type SearchLookupInput,
  type StudentLookupItem,
  type StudentLookupResult,
} from '../../../domain/lookup.types.js'

interface ClassroomLookupState {
  byId: Map<string, string | null>
  degraded: boolean
}

@Injectable()
export class SearchStudentsUseCase {
  private readonly logger = new Logger(SearchStudentsUseCase.name)

  constructor(
    private readonly studentDirectory: IStudentDirectoryPort,
    private readonly profileBatch: IProfileBatchPort,
    private readonly academicLookup: IAcademicLookupPort,
  ) {}

  async execute(input: SearchLookupInput): Promise<StudentLookupResult> {
    const limit = input.limit ?? DEFAULT_LOOKUP_LIMIT
    const term = input.search?.trim().toLowerCase() ?? ''

    try {
      const students = await this.studentDirectory.listActiveStudents()
      if (students.length === 0) {
        return { items: [], degraded: false }
      }

      const [profiles, classrooms] = await Promise.all([
        this.profileBatch.findByUserIds(students.map((s) => s.userId)),
        this.resolveClassroomsSafe(),
      ])

      const profileByUserId = new Map(profiles.map((p) => [p.userId, p]))
      let items: StudentLookupItem[] = students.map((student) => {
        const profile = profileByUserId.get(student.userId)
        return {
          id: student.id,
          userId: student.userId,
          name: profile?.name ?? '',
          nis: student.nis,
          nisn: student.nisn,
          gender: profile?.gender ?? null,
          birthPlace: profile?.birthPlace ?? null,
          birthDate: profile?.birthDate ?? null,
          classroomName: student.activeClassroomId
            ? (classrooms.byId.get(student.activeClassroomId) ?? null)
            : null,
        }
      })

      if (term) {
        items = items.filter(
          (item) =>
            item.name.toLowerCase().includes(term) ||
            item.nis.toLowerCase().includes(term) ||
            item.nisn.toLowerCase().includes(term),
        )
      }

      items.sort((a, b) => a.name.localeCompare(b.name))
      return {
        items: items.slice(0, limit),
        degraded: classrooms.degraded,
      }
    } catch (error: unknown) {
      this.logger.warn(`Student lookup degraded: ${String(error)}`)
      return { items: [], degraded: true }
    }
  }

  private async resolveClassroomsSafe(): Promise<ClassroomLookupState> {
    try {
      const activeYear = await this.academicLookup.getActiveAcademicYear()
      if (!activeYear) {
        return { byId: new Map(), degraded: false }
      }
      const classrooms = await this.academicLookup.listClassroomsByAcademicYear(
        activeYear.id,
      )
      return {
        byId: new Map(
          classrooms.map((row) => [row.id, row.name ?? row.code ?? null]),
        ),
        degraded: false,
      }
    } catch (error: unknown) {
      this.logger.warn(`Classroom lookup degraded: ${String(error)}`)
      return { byId: new Map(), degraded: true }
    }
  }
}
