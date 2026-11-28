import { AssessmentWeightResponseDto } from './dto/response/assessment-weight-response.dto.js'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import {
  Body,
  Controller,
  Get,
  ParseUUIDPipe,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger'

import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import { teachingActorOf } from './teaching-actor.js'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { ReplaceAssessmentWeightsDto } from './dto/request/replace-assessment-weights.dto.js'
import { GetAssessmentWeightsUseCase } from '../../application/use-cases/get-assessment-weights/get-assessment-weights.use-case.js'
import { ReplaceAssessmentWeightsUseCase } from '../../application/use-cases/replace-assessment-weights/replace-assessment-weights.use-case.js'

@ApiTags('AssessmentWeights')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessment-weights')
export class AssessmentWeightController {
  constructor(
    private readonly getAssessmentWeightsService: GetAssessmentWeightsUseCase,
    private readonly replaceAssessmentWeightsService: ReplaceAssessmentWeightsUseCase,
  ) {}

  @Get()
  @RequirePermissions('assessment-items.read')
  @ApiOperation({
    summary: 'Get the per-type weights for one teaching assignment',
    description:
      'Always returns all five assessment types; those never set come back as zero.',
  })
  @ApiQuery({ name: 'teachingAssignmentId', format: 'uuid' })
  async findAll(
    @Query('teachingAssignmentId', ParseUUIDPipe)
    teachingAssignmentId: string,
  ): Promise<AssessmentWeightResponseDto[]> {
    return (
      await this.getAssessmentWeightsService.execute(teachingAssignmentId)
    ).map((item) => AssessmentWeightResponseDto.fromDomain(item))
  }

  @Put()
  @RequirePermissions('assessment-items.update')
  @ApiOperation({
    summary: 'Replace the per-type weights for one teaching assignment',
    description:
      'The submitted weights must total 100. Types omitted or set to zero contribute nothing to the subject score.',
  })
  async replace(
    @Body() dto: ReplaceAssessmentWeightsDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AssessmentWeightResponseDto[]> {
    return (
      await this.replaceAssessmentWeightsService.execute(
        dto,
        teachingActorOf(user),
      )
    ).map((item) => AssessmentWeightResponseDto.fromDomain(item))
  }
}
