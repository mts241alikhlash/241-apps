import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator'
import {
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { SkipThrottle } from '@nestjs/throttler'
import { GetParticipantNumberUseCase } from '../../application/use-cases/get-participant-number/get-participant-number.use-case.js'
import { IssueParticipantNumbersUseCase } from '../../application/use-cases/issue-participant-numbers/issue-participant-numbers.use-case.js'
import { ListParticipantNumbersUseCase } from '../../application/use-cases/list-participant-numbers/list-participant-numbers.use-case.js'
import { LookupParticipantNumbersDto } from './dto/request/lookup-participant-numbers.dto.js'
import { ListParticipantNumbersResponseDto } from './dto/response/list-participant-numbers-response.dto.js'
import { ParticipantNumberResponseDto } from './dto/response/participant-number-response.dto.js'
import { GetStudentBiodataUseCase } from '../../application/use-cases/get-student-biodata/get-student-biodata.use-case.js'
import { GetStudentPublicSummaryUseCase } from '../../application/use-cases/get-student-public-summary/get-student-public-summary.use-case.js'
import { IStudentIdentityReadPort } from '../../domain/repositories/student-identity-read.port.js'
import { IStudentRepository } from '../../domain/repositories/student.repository.js'
import { StudentDirectoryQueryDto } from './dto/request/student-directory-query.dto.js'
import { StudentInternalSearchQueryDto } from './dto/request/student-internal-search.dto.js'
import { StudentDirectoryListResponseDto } from './dto/response/student-directory-response.dto.js'
import { StudentInternalSearchResponseDto } from './dto/response/student-internal-search-response.dto.js'
import { StudentPublicSummaryResponseDto } from './dto/response/student-public-summary-response.dto.js'

export class StudentIdByUserDataDto {
  @ApiProperty({ type: String, nullable: true })
  studentId!: string | null
}

export class StudentIdByUserResponseDto {
  @ApiProperty({
    description: 'null when the account owns no student record',
    type: () => StudentIdByUserDataDto,
  })
  data!: StudentIdByUserDataDto
}

export class StudentIdsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID('4', { each: true })
  ids!: string[]
}

export class StudentRefDto {
  @ApiProperty() id!: string

  @ApiProperty({
    description:
      "The student's account, so the caller resolves the name against " +
      'identity-service rather than against this service.',
  })
  userId!: string

  @ApiProperty() nis!: string
}

export class StudentBiodataPartyDto {
  @ApiProperty() name!: string

  @ApiProperty({ type: String, nullable: true }) occupation!: string | null
}

export class StudentBiodataDto {
  @ApiProperty() id!: string
  @ApiProperty() userId!: string
  @ApiProperty({ type: Number, nullable: true }) childOrder!: number | null
  @ApiProperty({ type: String, nullable: true }) familyStatus!: string | null

  @ApiProperty({ type: String, nullable: true })
  previousSchoolName!: string | null

  @ApiProperty({ type: String, nullable: true, description: 'YYYY-MM-DD' })
  admittedAt!: string | null

  @ApiProperty({ type: String, nullable: true })
  admittedGradeName!: string | null

  @ApiProperty({ type: () => StudentBiodataPartyDto, nullable: true })
  father!: StudentBiodataPartyDto | null

  @ApiProperty({ type: () => StudentBiodataPartyDto, nullable: true })
  mother!: StudentBiodataPartyDto | null

  @ApiProperty({ type: () => StudentBiodataPartyDto, nullable: true })
  guardian!: StudentBiodataPartyDto | null
}

export class StudentBiodataListResponseDto {
  @ApiProperty({ type: [StudentBiodataDto] })
  data!: StudentBiodataDto[]
}

export class StudentRefListResponseDto {
  @ApiProperty({ type: [StudentRefDto] })
  data!: StudentRefDto[]
}

export class IssueParticipantNumbersRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  semesterId!: string
}

export class IssueParticipantNumbersResponseDto {
  @ApiProperty({ description: 'How many numbers this call created' })
  issued!: number

  @ApiProperty({
    type: [String],
    description: 'Students without a grade level, so they got no number',
  })
  skipped!: string[]
}

@ApiTags('Students')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('students')
export class StudentInternalController {
  constructor(
    private readonly studentIdentityRead: IStudentIdentityReadPort,
    private readonly studentRepository: IStudentRepository,
    private readonly getBiodata: GetStudentBiodataUseCase,
    private readonly getParticipantNumber: GetParticipantNumberUseCase,
    private readonly issueNumbers: IssueParticipantNumbersUseCase,
    private readonly listParticipantNumbers: ListParticipantNumbersUseCase,
    private readonly getStudentPublicSummary: GetStudentPublicSummaryUseCase,
  ) {}

  @Get('internal/search')
  @ApiOperation({
    summary: 'Search students for internal services',
  })
  @ApiResponse({ status: 200, type: StudentInternalSearchResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async search(
    @Query() query: StudentInternalSearchQueryDto,
  ): Promise<StudentInternalSearchResponseDto> {
    const { data } = await this.studentRepository.findAll({
      page: 1,
      limit: query.limit ?? 50,
      ...(query.search && { search: query.search }),
      ...(query.status && { status: query.status }),
      ...(query.gradeId && { gradeId: query.gradeId }),
      ...(query.classroomId && { classroomId: query.classroomId }),
    })
    return StudentInternalSearchResponseDto.fromDomain(data)
  }

  @Get('public-summary')
  @ApiOperation({
    summary: 'Public active and graduated student counts for school profile',
  })
  @ApiResponse({ status: 200, type: StudentPublicSummaryResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async publicSummary(): Promise<StudentPublicSummaryResponseDto> {
    return StudentPublicSummaryResponseDto.fromDomain(
      await this.getStudentPublicSummary.execute(),
    )
  }

  @Get('directory')
  @ApiOperation({
    summary:
      'Students with NIS, NISN, and latest active classroom for internal services',
  })
  @ApiResponse({ status: 200, type: StudentDirectoryListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async directory(
    @Query() query: StudentDirectoryQueryDto,
  ): Promise<StudentDirectoryListResponseDto> {
    return StudentDirectoryListResponseDto.fromDomain(
      await this.studentIdentityRead.listDirectory(query.status),
    )
  }

  @Post('by-ids')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Students for a batch of ids',
    description:
      'academic-service holds the four class officers as ids on a ' +
      'classroom structure and renders a name and a NIS beside each. Ids ' +
      'that match nothing are absent from the response rather than returned ' +
      'as null.',
  })
  @ApiResponse({ status: 200, type: StudentRefListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byIds(@Body() dto: StudentIdsDto): Promise<StudentRefListResponseDto> {
    const rows = await this.studentIdentityRead.listRefsByIds(dto.ids)
    return {
      data: rows.map(({ id, userId, nis }) => ({ id, userId, nis })),
    }
  }

  @Post('biodata/by-ids')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Biodata for a batch of students',
    description:
      'The rapor identity page needs the family and admission fields that ' +
      'live on the student and its parents, with the grade and occupation ' +
      'names already resolved. Ids that match nothing are absent.',
  })
  @ApiResponse({ status: 200, type: StudentBiodataListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async biodataByIds(
    @Body() dto: StudentIdsDto,
  ): Promise<StudentBiodataListResponseDto> {
    return { data: await this.getBiodata.execute(dto.ids) }
  }

  @Post('participant-numbers/issue')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Issue the missing participant numbers of a semester',
    description:
      'exam-service calls this after creating an activity so its students ' +
      'already have a number. Idempotent: students that have one are kept.',
  })
  @ApiResponse({ status: 200, type: IssueParticipantNumbersResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async issueParticipantNumbers(
    @Body() dto: IssueParticipantNumbersRequestDto,
  ): Promise<IssueParticipantNumbersResponseDto> {
    return this.issueNumbers.execute(dto.semesterId)
  }

  @Post('participant-numbers/lookup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Participant numbers of many students in one semester',
    description:
      'exam-service projects the numbers into a whole exam roster. Students ' +
      'without a number in the semester are absent from the response.',
  })
  @ApiResponse({ status: 200, type: ListParticipantNumbersResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async listNumbers(
    @Body() dto: LookupParticipantNumbersDto,
  ): Promise<ListParticipantNumbersResponseDto> {
    return {
      data: await this.listParticipantNumbers.execute(
        dto.studentIds,
        dto.semesterId,
      ),
    }
  }

  @Get('by-user/:userId')
  @ApiOperation({ summary: 'Resolve an account to its student record' })
  @ApiResponse({ status: 200, type: StudentIdByUserResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byUser(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<StudentIdByUserResponseDto> {
    return {
      data: {
        studentId: await this.studentIdentityRead.findStudentIdByUserId(userId),
      },
    }
  }

  @Get('by-id/:studentId/participant-number')
  @ApiOperation({
    summary: 'A student’s participant number, for service callers',
    description:
      'exam-service projects the number into a student’s exam list, so it ' +
      'cannot use the account-token route. Null when no number was issued.',
  })
  @ApiParam({ name: 'studentId', format: 'uuid' })
  @ApiQuery({ name: 'semesterId', required: false, format: 'uuid' })
  @ApiResponse({ status: 200, type: ParticipantNumberResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async participantNumber(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query('semesterId', new ParseUUIDPipe({ optional: true }))
    semesterId?: string,
  ): Promise<ParticipantNumberResponseDto> {
    return ParticipantNumberResponseDto.fromDomain(
      await this.getParticipantNumber.execute(studentId, semesterId),
    )
  }
}
