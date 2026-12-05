import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { SkipThrottle } from '@nestjs/throttler'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { IPayrollRunRepository } from '../domain/interfaces/payroll-run-repository.interface.js'
import { PayrollRunQueryDto } from '../dto/request/payroll-run-query.dto.js'
import { PayrollRunInternalListResponseDto } from '../dto/response/payroll-run-internal.response.dto.js'

@ApiTags('Payroll — Internal')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('payroll/internal')
export class PayrollRunInternalController {
  constructor(private readonly runs: IPayrollRunRepository) {}

  @Get('runs')
  @ApiOperation({ summary: 'List payroll runs for internal services' })
  @ApiResponse({ status: 200, type: PayrollRunInternalListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async listRuns(
    @Query() query: PayrollRunQueryDto,
  ): Promise<PayrollRunInternalListResponseDto> {
    const runs = await this.runs.findAll({
      ...(query.year !== undefined && { year: query.year }),
      ...(query.status !== undefined && { status: query.status }),
    })
    return PayrollRunInternalListResponseDto.fromDomain(runs)
  }
}
