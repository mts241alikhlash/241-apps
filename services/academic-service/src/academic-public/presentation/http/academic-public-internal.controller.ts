import { Controller, Get, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { SkipThrottle } from '@nestjs/throttler'
import { GetAcademicPublicSummaryUseCase } from '../../application/use-cases/get-academic-public-summary/get-academic-public-summary.use-case.js'
import { AcademicPublicSummaryResponseDto } from './dto/response/academic-public-summary-response.dto.js'

@ApiTags('Academic Public')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('academic-public')
export class AcademicPublicInternalController {
  constructor(
    private readonly getAcademicPublicSummaryUseCase: GetAcademicPublicSummaryUseCase,
  ) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Active academic summary for public school profile',
  })
  @ApiResponse({ status: 200, type: AcademicPublicSummaryResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async summary(): Promise<AcademicPublicSummaryResponseDto> {
    return AcademicPublicSummaryResponseDto.fromDomain(
      await this.getAcademicPublicSummaryUseCase.execute(),
    )
  }
}
