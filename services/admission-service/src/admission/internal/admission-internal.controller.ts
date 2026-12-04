import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { SkipThrottle } from '@nestjs/throttler'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { IAdmissionApplicationRepository } from '../application/domain/repositories/admission-application-repository.js'
import {
  AdmissionInternalApplicationListResponseDto,
  AdmissionInternalApplicationsQueryDto,
  AdmissionInternalByUsersDto,
} from './dto/admission-internal.dto.js'

@ApiTags('Admission — Internal')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('admissions/internal')
export class AdmissionInternalController {
  constructor(
    private readonly applicationRepository: IAdmissionApplicationRepository,
  ) {}

  @Get('applications')
  @ApiOperation({
    summary: 'Search admission applications for internal services',
  })
  @ApiResponse({
    status: 200,
    type: AdmissionInternalApplicationListResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async listApplications(
    @Query() query: AdmissionInternalApplicationsQueryDto,
  ): Promise<AdmissionInternalApplicationListResponseDto> {
    const { data } = await this.applicationRepository.findAll({
      page: 1,
      limit: query.limit ?? 50,
      ...(query.search && { search: query.search }),
      ...(query.status && { status: query.status }),
      ...(query.waveId && { waveId: query.waveId }),
    })
    return AdmissionInternalApplicationListResponseDto.fromDomain(data)
  }

  @Post('applications/by-users')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lookup admission applications by user IDs' })
  @ApiResponse({
    status: 200,
    type: AdmissionInternalApplicationListResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byUsers(
    @Body() dto: AdmissionInternalByUsersDto,
  ): Promise<AdmissionInternalApplicationListResponseDto> {
    const rows = await this.applicationRepository.findManyByUserIds(dto.userIds)
    return AdmissionInternalApplicationListResponseDto.fromDomain(rows)
  }
}
