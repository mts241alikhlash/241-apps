import { ApiProperty } from '@nestjs/swagger'
import type { PayrollRunWithTotals } from '../../domain/entities/payroll-run.entity.js'
import { PayrollRunResponseDto } from './payroll-run.response.dto.js'

export class PayrollRunInternalListResponseDto {
  @ApiProperty({ type: () => [PayrollRunResponseDto] })
  data!: PayrollRunResponseDto[]

  static fromDomain(
    runs: PayrollRunWithTotals[],
  ): PayrollRunInternalListResponseDto {
    const dto = new PayrollRunInternalListResponseDto()
    dto.data = runs.map((run) => PayrollRunResponseDto.fromDomain(run))
    return dto
  }
}
