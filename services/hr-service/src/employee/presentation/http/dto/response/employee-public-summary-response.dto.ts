import { ApiProperty } from '@nestjs/swagger'
import type { GetEmployeePublicSummaryUseCase } from '../../../../application/use-cases/get-employee-public-summary/get-employee-public-summary.use-case.js'

type EmployeePublicSummaryOutput = Awaited<
  ReturnType<GetEmployeePublicSummaryUseCase['execute']>
>
type EmployeePublicLeadershipOutput =
  EmployeePublicSummaryOutput['leadership'][number]

export class EmployeePublicLeadershipItemDto {
  @ApiProperty({ type: String })
  userId!: string

  @ApiProperty({ type: String })
  positionName!: string

  static fromDomain(
    domain: EmployeePublicLeadershipOutput,
  ): EmployeePublicLeadershipItemDto {
    const dto = new EmployeePublicLeadershipItemDto()
    dto.userId = domain.userId
    dto.positionName = domain.positionName
    return dto
  }
}

export class EmployeePublicSummaryDataDto {
  @ApiProperty({ type: Number })
  totalEmployees!: number

  @ApiProperty({ type: Number })
  teacherCount!: number

  @ApiProperty({ type: Number })
  staffCount!: number

  @ApiProperty({ type: () => EmployeePublicLeadershipItemDto, isArray: true })
  leadership!: EmployeePublicLeadershipItemDto[]

  static fromDomain(
    domain: EmployeePublicSummaryOutput,
  ): EmployeePublicSummaryDataDto {
    const dto = new EmployeePublicSummaryDataDto()
    dto.totalEmployees = domain.totalEmployees
    dto.teacherCount = domain.teacherCount
    dto.staffCount = domain.staffCount
    dto.leadership = domain.leadership.map((item) =>
      EmployeePublicLeadershipItemDto.fromDomain(item),
    )
    return dto
  }
}

export class EmployeePublicSummaryResponseDto {
  @ApiProperty({ type: () => EmployeePublicSummaryDataDto })
  data!: EmployeePublicSummaryDataDto

  static fromDomain(
    domain: EmployeePublicSummaryOutput,
  ): EmployeePublicSummaryResponseDto {
    const dto = new EmployeePublicSummaryResponseDto()
    dto.data = EmployeePublicSummaryDataDto.fromDomain(domain)
    return dto
  }
}
