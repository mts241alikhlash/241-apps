import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import {
  RequireAnyPermission,
  RequirePermissions,
} from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import { IAdmissionLookupPort } from '../../platform/admission-lookup/admission-lookup.port.js'
import { IStudentLookupPort } from '../../platform/student-lookup/student-lookup.port.js'
import {
  ListClassroomsQueryDto,
  SearchApplicantsQueryDto,
  SearchStudentsQueryDto,
} from './dto/finance-references-query.dto.js'
import {
  AcademicYearRefResponseDto,
  ApplicantRefResponseDto,
  ClassroomRefResponseDto,
  GradeRefResponseDto,
  SemesterRefResponseDto,
  StudentRefResponseDto,
} from './dto/finance-references.dto.js'

@ApiTags('Finance References')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-references')
export class FinanceReferencesController {
  constructor(
    private readonly academicLookup: IAcademicLookupPort,
    private readonly studentLookup: IStudentLookupPort,
    private readonly admissionLookup: IAdmissionLookupPort,
  ) {}

  @Get('academic-years')
  @RequireAnyPermission('finance-reports.read', 'finance-budgets.read')
  @ApiOperation({
    summary: 'List academic years proxied from academic-service',
  })
  @ApiResponse({ status: 200, type: [AcademicYearRefResponseDto] })
  async listAcademicYears(): Promise<AcademicYearRefResponseDto[]> {
    const [years, active] = await Promise.all([
      this.academicLookup.listAcademicYears(),
      this.academicLookup.activeAcademicYear().catch(() => null),
    ])
    return years.map((year) =>
      AcademicYearRefResponseDto.fromDomain(year, active?.id === year.id),
    )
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

  @Get('grades')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'List active grades proxied from academic-service' })
  @ApiResponse({ status: 200, type: [GradeRefResponseDto] })
  async listGrades(): Promise<GradeRefResponseDto[]> {
    const grades = await this.academicLookup.listGrades()
    return grades.map((grade) => GradeRefResponseDto.fromDomain(grade))
  }

  @Get('classrooms')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'List classrooms proxied from academic-service' })
  @ApiResponse({ status: 200, type: [ClassroomRefResponseDto] })
  async listClassrooms(
    @Query() query: ListClassroomsQueryDto,
  ): Promise<ClassroomRefResponseDto[]> {
    const classrooms = await this.academicLookup.listClassrooms({
      academicYearId: query.academicYearId,
      gradeId: query.gradeId,
    })
    return classrooms.map((classroom) =>
      ClassroomRefResponseDto.fromDomain(classroom),
    )
  }

  @Get('students')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({ summary: 'Search students proxied from student-service' })
  @ApiResponse({ status: 200, type: [StudentRefResponseDto] })
  async listStudents(
    @Query() query: SearchStudentsQueryDto,
  ): Promise<StudentRefResponseDto[]> {
    const students = await this.studentLookup.searchStudents({
      search: query.search,
      status: query.status,
      gradeId: query.gradeId,
      classroomId: query.classroomId,
      limit: query.limit,
    })
    return students.map((student) => StudentRefResponseDto.fromDomain(student))
  }

  @Get('applicants')
  @RequirePermissions('finance-reports.read')
  @ApiOperation({
    summary: 'Search admission applicants proxied from admission-service',
  })
  @ApiResponse({ status: 200, type: [ApplicantRefResponseDto] })
  async listApplicants(
    @Query() query: SearchApplicantsQueryDto,
  ): Promise<ApplicantRefResponseDto[]> {
    const applicants = await this.admissionLookup.listApplications({
      search: query.search,
      status: query.status,
      waveId: query.waveId,
      limit: query.limit,
    })
    return applicants.map((applicant) =>
      ApplicantRefResponseDto.fromDomain(applicant),
    )
  }
}
