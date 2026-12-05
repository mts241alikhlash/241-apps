import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common'
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator'
import {
  ApiOperation,
  ApiProperty,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { SkipThrottle } from '@nestjs/throttler'
import { IAcademicYearRepository } from '../../domain/repositories/academic-year.repository.js'

export class AcademicYearSummaryDto {
  @ApiProperty() id!: string
  @ApiProperty() name!: string
}

export class AcademicYearIdsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('4', { each: true })
  ids!: string[]
}

export class AcademicYearSummaryListResponseDto {
  @ApiProperty({ type: [AcademicYearSummaryDto] })
  data!: AcademicYearSummaryDto[]
}

export class AcademicYearSummaryResponseDto {
  @ApiProperty({ type: AcademicYearSummaryDto, nullable: true })
  data!: AcademicYearSummaryDto | null
}

@ApiTags('Academic Years')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('academic-years')
export class AcademicYearInternalController {
  constructor(
    private readonly academicYearRepository: IAcademicYearRepository,
  ) {}

  @Get('active')
  @ApiOperation({ summary: 'The academic year currently marked active' })
  @ApiResponse({ status: 200, type: AcademicYearSummaryResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async active(): Promise<AcademicYearSummaryResponseDto> {
    const year = await this.academicYearRepository.findActive()
    return { data: year ? { id: year.id, name: year.name } : null }
  }

  @Get('list')
  @ApiOperation({ summary: 'All academic years, newest first' })
  @ApiResponse({ status: 200, type: AcademicYearSummaryListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async list(): Promise<AcademicYearSummaryListResponseDto> {
    const { data } = await this.academicYearRepository.findAll({
      page: 1,
      limit: 200,
    })
    return {
      data: [...data]
        .filter((year) => year.deletedAt == null)
        .sort((a, b) => b.startYear - a.startYear)
        .map((year) => ({ id: year.id, name: year.name })),
    }
  }

  @Post('by-ids')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Academic years for a batch of ids' })
  @ApiResponse({ status: 200, type: AcademicYearSummaryListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byIds(
    @Body() dto: AcademicYearIdsDto,
  ): Promise<AcademicYearSummaryListResponseDto> {
    const years = await this.academicYearRepository.findManyByIds(dto.ids)
    return { data: years.map((year) => ({ id: year.id, name: year.name })) }
  }

  @Get(':id/summary')
  @ApiOperation({ summary: 'Academic year name' })
  @ApiResponse({ status: 200, type: AcademicYearSummaryResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async summary(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AcademicYearSummaryResponseDto> {
    const year = await this.academicYearRepository.findById(id)
    return { data: year ? { id: year.id, name: year.name } : null }
  }
}
