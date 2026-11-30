import { Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { HOMEROOM_READ_ALL_PERMISSION } from '../../../constants/homeroom.constants.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import { resolveHomeroomSemester } from '../../services/resolve-homeroom-semester.js'

export interface HomeroomClassroomOption {
  id: string
  code: string
  name: string | null
}

@Injectable()
export class ListHomeroomClassroomsUseCase {
  constructor(
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly academic: IAcademicLookupPort,
  ) {}

  async execute(
    caller: HomeroomCaller,
    semesterId?: string,
  ): Promise<HomeroomClassroomOption[]> {
    const semester = await resolveHomeroomSemester(this.academic, semesterId)
    if (caller.permissions.includes(HOMEROOM_READ_ALL_PERMISSION)) {
      return this.academic.listSemesterClassrooms(semester.id)
    }
    const employeeId = await this.employees.findEmployeeIdByUserId(caller.id)
    if (employeeId === null) return []
    return this.academic.listSupervisedClassrooms(employeeId, semester.id)
  }
}
