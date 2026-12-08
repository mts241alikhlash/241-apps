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
import { SkipThrottle } from '@nestjs/throttler'
import { ProvisioningTokenGuard } from '../../guards/provisioning-token.guard.js'
import { IEmployeeIdentityReadPort } from '../../domain/repositories/employee-identity-read.port.js'
import { GetEmployeePublicSummaryUseCase } from '../../application/use-cases/get-employee-public-summary/get-employee-public-summary.use-case.js'
import { EmployeeDirectoryListResponseDto } from './dto/response/employee-directory-response.dto.js'
import { EmployeePublicSummaryResponseDto } from './dto/response/employee-public-summary-response.dto.js'
import { EmployeeRosterResponseDto } from './dto/response/employee-roster-response.dto.js'

export class EmployeeIdByUserDataDto {
  @ApiProperty({ type: String, nullable: true })
  employeeId!: string | null
}

export class EmployeeExistsDataDto {
  @ApiProperty({ type: Boolean })
  exists!: boolean
}

export class EmployeeNumbersDataDto {
  @ApiProperty({ type: String, nullable: true })
  nip!: string | null

  @ApiProperty({ type: String, nullable: true })
  nuptk!: string | null
}

export class EmployeeNumbersResponseDto {
  @ApiProperty({ type: () => EmployeeNumbersDataDto })
  data!: EmployeeNumbersDataDto
}

export class EmployeeIdByUserResponseDto {
  @ApiProperty({
    description: 'null when the account owns no employee record',
    type: () => EmployeeIdByUserDataDto,
  })
  data!: EmployeeIdByUserDataDto
}

export class EmployeeExistsResponseDto {
  @ApiProperty({
    description: 'false when missing or soft-deleted',
    type: () => EmployeeExistsDataDto,
  })
  data!: EmployeeExistsDataDto
}

export class EmployeeIdsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID('4', { each: true })
  ids!: string[]
}

export class EmployeeRefDto {
  @ApiProperty() id!: string

  @ApiProperty({
    description:
      "The employee's account, so the caller resolves the name against " +
      'identity-service rather than against this service.',
  })
  userId!: string

  @ApiProperty({ nullable: true }) nip!: string | null
}

export class EmployeeRefListResponseDto {
  @ApiProperty({ type: [EmployeeRefDto] })
  data!: EmployeeRefDto[]
}

@ApiTags('Employees')
@Public()
@SkipThrottle()
@UseGuards(ProvisioningTokenGuard)
@Controller('employees')
export class EmployeeInternalController {
  constructor(
    private readonly employeeIdentityRead: IEmployeeIdentityReadPort,
    private readonly getEmployeePublicSummaryUseCase: GetEmployeePublicSummaryUseCase,
  ) {}

  @Get('public-summary')
  @ApiOperation({
    summary:
      'Public employee counts and leadership user ids for school profile',
  })
  @ApiResponse({ status: 200, type: EmployeePublicSummaryResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async publicSummary(): Promise<EmployeePublicSummaryResponseDto> {
    return EmployeePublicSummaryResponseDto.fromDomain(
      await this.getEmployeePublicSummaryUseCase.execute(),
    )
  }

  @Get('roster')
  @ApiOperation({
    summary: 'User ids of every employee, for payroll',
    description:
      'Deliberately returns ids alone: the caller resolves names and the ' +
      'active flag from identity-service, so a field added to the employee ' +
      'record here cannot change what payroll reads. Not filtered by ' +
      'position, position category, or employment type (FR-055, FR-056).',
  })
  @ApiResponse({ status: 200, type: EmployeeRosterResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async roster(): Promise<EmployeeRosterResponseDto> {
    return { data: await this.employeeIdentityRead.listRosterUserIds() }
  }

  @Get('directory')
  @ApiOperation({
    summary:
      'Active employees with NIP and active positions for internal services',
  })
  @ApiResponse({ status: 200, type: EmployeeDirectoryListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async directory(): Promise<EmployeeDirectoryListResponseDto> {
    return EmployeeDirectoryListResponseDto.fromDomain(
      await this.employeeIdentityRead.listDirectory(),
    )
  }

  @Post('by-ids')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Employees for a batch of ids',
    description:
      'academic-service holds `employee_id` on teaching assignments and ' +
      'classroom supervisors and renders a name beside each. Ids that match ' +
      'nothing are absent from the response rather than returned as null.',
  })
  @ApiResponse({ status: 200, type: EmployeeRefListResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byIds(
    @Body() dto: EmployeeIdsDto,
  ): Promise<EmployeeRefListResponseDto> {
    return { data: await this.employeeIdentityRead.listRefsByIds(dto.ids) }
  }

  @Get('by-user/:userId/numbers')
  @ApiOperation({ summary: 'NIP and NUPTK of an account, for signatures' })
  @ApiResponse({ status: 200, type: EmployeeNumbersResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async numbers(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<EmployeeNumbersResponseDto> {
    return {
      data: await this.employeeIdentityRead.findNumbersByUserId(userId),
    }
  }

  @Get('by-user/:userId')
  @ApiOperation({ summary: 'Resolve an account to its employee record' })
  @ApiResponse({ status: 200, type: EmployeeIdByUserResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byUser(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<EmployeeIdByUserResponseDto> {
    return {
      data: {
        employeeId:
          await this.employeeIdentityRead.findEmployeeIdByUserId(userId),
      },
    }
  }

  @Get(':id/exists')
  @ApiOperation({ summary: 'Whether an employee record exists and is live' })
  @ApiResponse({ status: 200, type: EmployeeExistsResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async exists(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<EmployeeExistsResponseDto> {
    return {
      data: { exists: await this.employeeIdentityRead.employeeExists(id) },
    }
  }
}
