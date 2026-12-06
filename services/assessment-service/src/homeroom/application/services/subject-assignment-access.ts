import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import type { HomeroomCaller } from './homeroom-access.service.js'
import { resolveHomeroomSemester } from './resolve-homeroom-semester.js'

const MANAGE_EVERY_SCORE = 'student-scores.manage'

export interface SubjectAssignmentScope {
  semesterId: string
  teachingAssignmentId: string
}

export async function resolveSubjectAssignment(
  academic: IAcademicLookupPort,
  input: { classroomId: string; subjectId: string; semesterId?: string },
): Promise<SubjectAssignmentScope> {
  const semester = await resolveHomeroomSemester(academic, input.semesterId)
  const teachingAssignmentId = await academic.findTeachingAssignmentId(
    input.classroomId,
    input.subjectId,
    semester.id,
  )
  if (teachingAssignmentId === null) {
    throw new NotFoundException(
      'Belum ada pengampu mapel ini di kelas tersebut',
    )
  }
  return { semesterId: semester.id, teachingAssignmentId }
}

export async function assertMayWriteSubject(
  academic: IAcademicLookupPort,
  employees: IEmployeeIdentityReadPort,
  caller: HomeroomCaller,
  scope: SubjectAssignmentScope,
  refusal: string,
): Promise<void> {
  if (caller.permissions.includes(MANAGE_EVERY_SCORE)) return
  const employeeId = await employees.findEmployeeIdByUserId(caller.id)
  const taught = employeeId
    ? await academic.listTeachingAssignmentsByEmployee(
        employeeId,
        scope.semesterId,
      )
    : []
  if (!taught.some((a) => a.id === scope.teachingAssignmentId)) {
    throw new ForbiddenException(refusal)
  }
}
