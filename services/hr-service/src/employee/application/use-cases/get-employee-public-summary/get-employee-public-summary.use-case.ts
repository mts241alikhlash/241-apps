import { Injectable } from '@nestjs/common'
import {
  IEmployeeIdentityReadPort,
  POSITION_CATEGORY_CODE,
  PRINCIPAL_POSITION_KEYWORD,
  type EmployeePublicLeadership,
  type EmployeePublicSummary,
  type PublicSummaryPositionRow,
} from '../../../domain/repositories/employee-identity-read.port.js'

@Injectable()
export class GetEmployeePublicSummaryUseCase {
  constructor(
    private readonly employeeIdentityRead: IEmployeeIdentityReadPort,
  ) {}

  async execute(): Promise<EmployeePublicSummary> {
    const source = await this.employeeIdentityRead.getPublicSummarySource()
    const activePositions = source.positions.filter(isActivePositionRow)

    const teacherIds = new Set<string>()
    const staffIds = new Set<string>()
    const leadership: EmployeePublicLeadership[] = []

    for (const row of activePositions) {
      if (row.categoryCode === POSITION_CATEGORY_CODE.EDUCATOR) {
        teacherIds.add(row.employeeId)
      } else if (row.categoryCode === POSITION_CATEGORY_CODE.EDUCATION_STAFF) {
        staffIds.add(row.employeeId)
      } else if (row.categoryCode === POSITION_CATEGORY_CODE.LEADERSHIP) {
        leadership.push({
          userId: row.userId,
          positionName: row.positionName,
        })
      }
    }

    leadership.sort(compareLeadership)

    return {
      totalEmployees: source.totalEmployees,
      teacherCount: teacherIds.size,
      staffCount: staffIds.size,
      leadership,
    }
  }
}

function isActivePositionRow(row: PublicSummaryPositionRow): boolean {
  return (
    row.deletedAt == null &&
    row.employeeDeletedAt == null &&
    row.positionDeletedAt == null &&
    row.categoryDeletedAt == null &&
    row.positionIsActive !== false
  )
}

function compareLeadership(
  a: EmployeePublicLeadership,
  b: EmployeePublicLeadership,
): number {
  const aIsPrincipal = a.positionName
    .toLowerCase()
    .includes(PRINCIPAL_POSITION_KEYWORD)
  const bIsPrincipal = b.positionName
    .toLowerCase()
    .includes(PRINCIPAL_POSITION_KEYWORD)

  if (aIsPrincipal !== bIsPrincipal) {
    return aIsPrincipal ? -1 : 1
  }

  const positionDiff = a.positionName.localeCompare(b.positionName)
  if (positionDiff !== 0) {
    return positionDiff
  }

  return a.userId.localeCompare(b.userId)
}
