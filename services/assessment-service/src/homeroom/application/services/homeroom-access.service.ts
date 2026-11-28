import { ForbiddenException, Injectable } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import {
  HOMEROOM_ACCESS_REFUSED_MESSAGE,
  HOMEROOM_MANAGE_ALL_PERMISSION,
  HOMEROOM_READ_ALL_PERMISSION,
} from '../../constants/homeroom.constants.js'

export interface HomeroomCaller {
  id: string
  permissions: string[]
}

export type HomeroomScope = 'read' | 'manage'

@Injectable()
export class HomeroomAccessService {
  constructor(
    private readonly employees: IEmployeeIdentityReadPort,
    private readonly academic: IAcademicLookupPort,
  ) {}

  async ensure(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId: string,
    scope: HomeroomScope,
  ): Promise<void> {
    const allPermission =
      scope === 'read'
        ? HOMEROOM_READ_ALL_PERMISSION
        : HOMEROOM_MANAGE_ALL_PERMISSION
    if (caller.permissions.includes(allPermission)) return

    const employeeId = await this.employees.findEmployeeIdByUserId(caller.id)
    if (employeeId === null) {
      throw new ForbiddenException(HOMEROOM_ACCESS_REFUSED_MESSAGE)
    }

    const supervises = await this.academic.supervisesClassroom(
      employeeId,
      classroomId,
      semesterId,
    )
    if (!supervises) {
      throw new ForbiddenException(HOMEROOM_ACCESS_REFUSED_MESSAGE)
    }
  }
}
