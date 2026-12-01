import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { SkipThrottle } from '@nestjs/throttler'
import { AchievementUseCases } from '../../application/achievement.use-cases.js'
import {
  AchievementDto,
  AchievementListResponseDto,
  AchievementLookupDto,
} from './achievement.dto.js'

@ApiTags('Achievements')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('achievements')
export class AchievementInternalController {
  constructor(private readonly useCases: AchievementUseCases) {}

  @Post('by-enrollments')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Achievements of the given students in a term, for the rapor',
  })
  @ApiResponse({ status: 200, type: AchievementListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byEnrollments(
    @Body() dto: AchievementLookupDto,
  ): Promise<AchievementListResponseDto> {
    const rows = await this.useCases.list(dto.semesterId, dto.enrollmentIds)
    return { data: rows.map((row) => AchievementDto.of(row)) }
  }
}
