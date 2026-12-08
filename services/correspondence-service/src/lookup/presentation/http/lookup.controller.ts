import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequireAnyPermission } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { GetLookupContextUseCase } from '../../application/use-cases/get-context/get-context.use-case.js'
import { SearchEmployeesUseCase } from '../../application/use-cases/search-employees/search-employees.use-case.js'
import { SearchStudentsUseCase } from '../../application/use-cases/search-students/search-students.use-case.js'
import { SearchLookupQueryDto } from './dto/lookup-query.dto.js'
import {
  EmployeeLookupListResponseDto,
  LookupContextResponseDto,
  StudentLookupListResponseDto,
} from './dto/lookup-response.dto.js'

@ApiTags('Correspondence Lookups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/lookups')
export class LookupController {
  constructor(
    private readonly getContextUseCase: GetLookupContextUseCase,
    private readonly searchStudentsUseCase: SearchStudentsUseCase,
    private readonly searchEmployeesUseCase: SearchEmployeesUseCase,
  ) {}

  @Get('context')
  @RequireAnyPermission(
    'correspondence-letters.read',
    'correspondence-settings.read',
    'correspondence-incoming.read',
    'correspondence-dispositions.read-own',
    'correspondence-dispositions.read',
  )
  @ApiOperation({
    summary: 'Get active academic year and school profile context',
  })
  @ApiResponse({ status: 200, type: LookupContextResponseDto })
  async getContext(): Promise<LookupContextResponseDto> {
    const context = await this.getContextUseCase.execute()
    return LookupContextResponseDto.fromDomain(context)
  }

  @Get('students')
  @RequireAnyPermission(
    'correspondence-letters.read',
    'correspondence-letters.create',
    'correspondence-letters.update',
  )
  @ApiOperation({ summary: 'Search active students with degraded fallback' })
  @ApiResponse({ status: 200, type: StudentLookupListResponseDto })
  async searchStudents(
    @Query() query: SearchLookupQueryDto,
  ): Promise<StudentLookupListResponseDto> {
    const result = await this.searchStudentsUseCase.execute({
      search: query.search,
      limit: query.limit,
    })
    return StudentLookupListResponseDto.fromDomain(result)
  }

  @Get('employees')
  @RequireAnyPermission(
    'correspondence-letters.read',
    'correspondence-letters.create',
    'correspondence-letters.update',
    'correspondence-dispositions.manage',
    'correspondence-dispositions.read',
  )
  @ApiOperation({ summary: 'Search active employees with degraded fallback' })
  @ApiResponse({ status: 200, type: EmployeeLookupListResponseDto })
  async searchEmployees(
    @Query() query: SearchLookupQueryDto,
  ): Promise<EmployeeLookupListResponseDto> {
    const result = await this.searchEmployeesUseCase.execute({
      search: query.search,
      limit: query.limit,
    })
    return EmployeeLookupListResponseDto.fromDomain(result)
  }
}
