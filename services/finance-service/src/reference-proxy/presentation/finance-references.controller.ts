import { Controller, Get, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import {
  AcademicYearRefResponseDto,
  SemesterRefResponseDto,
} from './dto/finance-references.dto.js'

@ApiTags('Finance References')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-references')
export class FinanceReferencesController {
  constructor(private readonly academicLookup: IAcademicLookupPort) {}

  @Get('academic-years')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary: 'List academic years proxied from academic-service',
  })
  @ApiResponse({ status: 200, type: [AcademicYearRefResponseDto] })
  async listAcademicYears(): Promise<AcademicYearRefResponseDto[]> {
    const years = await this.academicLookup.listAcademicYears()
    return years.map((year) => AcademicYearRefResponseDto.fromDomain(year))
  }

  @Get('semesters')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'List semesters proxied from academic-service' })
  @ApiResponse({ status: 200, type: [SemesterRefResponseDto] })
  async listSemesters(): Promise<SemesterRefResponseDto[]> {
    const semesters = await this.academicLookup.listSemesters()
    return semesters.map((semester) =>
      SemesterRefResponseDto.fromDomain(semester),
    )
  }
}
