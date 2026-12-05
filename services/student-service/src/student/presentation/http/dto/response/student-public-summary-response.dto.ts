import { ApiProperty } from '@nestjs/swagger'
import type { GetStudentPublicSummaryUseCase } from '../../../../application/use-cases/get-student-public-summary/get-student-public-summary.use-case.js'

type StudentPublicSummaryOutput = Awaited<
  ReturnType<GetStudentPublicSummaryUseCase['execute']>
>

export class StudentPublicSummaryDataDto {
  @ApiProperty({ type: Number })
  activeStudentCount!: number

  @ApiProperty({ type: Number })
  graduatedStudentCount!: number

  static fromDomain(
    domain: StudentPublicSummaryOutput,
  ): StudentPublicSummaryDataDto {
    const dto = new StudentPublicSummaryDataDto()
    dto.activeStudentCount = domain.activeStudentCount
    dto.graduatedStudentCount = domain.graduatedStudentCount
    return dto
  }
}

export class StudentPublicSummaryResponseDto {
  @ApiProperty({ type: () => StudentPublicSummaryDataDto })
  data!: StudentPublicSummaryDataDto

  static fromDomain(
    domain: StudentPublicSummaryOutput,
  ): StudentPublicSummaryResponseDto {
    const dto = new StudentPublicSummaryResponseDto()
    dto.data = StudentPublicSummaryDataDto.fromDomain(domain)
    return dto
  }
}
