import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { SkipThrottle } from '@nestjs/throttler'
import { SubjectLayoutUseCases } from '../../application/subject-layout.use-cases.js'
import { SubjectLayoutResponseDto } from './subject-layout.dto.js'

@ApiTags('Subject Layouts')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('subject-layouts')
export class SubjectLayoutInternalController {
  constructor(private readonly useCases: SubjectLayoutUseCases) {}

  @Get('by-grade/:gradeId')
  @ApiOperation({ summary: 'Subject order of a grade, for the rapor' })
  @ApiResponse({ status: 200, type: SubjectLayoutResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byGrade(
    @Param('gradeId', ParseUUIDPipe) gradeId: string,
  ): Promise<SubjectLayoutResponseDto> {
    return { data: await this.useCases.list(gradeId) }
  }
}
