import { NotFoundException } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { HOMEROOM_NO_ACTIVE_SEMESTER_MESSAGE } from '../../constants/homeroom.constants.js'

export interface HomeroomSemester {
  id: string
  isEven: boolean
}

export async function resolveHomeroomSemester(
  academic: IAcademicLookupPort,
  semesterId?: string,
): Promise<HomeroomSemester> {
  const semester = semesterId
    ? await academic.findSemester(semesterId)
    : await academic.findActiveSemester()
  if (!semester) {
    throw new NotFoundException(HOMEROOM_NO_ACTIVE_SEMESTER_MESSAGE)
  }
  return {
    id: semester.id,
    isEven: /genap/i.test(semester.typeName ?? ''),
  }
}
