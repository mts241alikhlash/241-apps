import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { BulkSppUseCase } from '../../application/use-cases/bulk-spp/bulk-spp.use-case.js'
import { GetBillUseCase } from '../../application/use-cases/get-bill/get-bill.use-case.js'
import { IssueBillUseCase } from '../../application/use-cases/issue-bill/issue-bill.use-case.js'
import { ListBillsUseCase } from '../../application/use-cases/list-bills/list-bills.use-case.js'
import {
  BulkSppRequestDto,
  IssueBillRequestDto,
  ListBillsQueryDto,
} from './dto/bill-request.dto.js'
import {
  BulkSppResponseDto,
  StudentBillListResponseDto,
  StudentBillResponseDto,
} from './dto/bill-response.dto.js'

@ApiTags('Finance Bills')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-bills')
export class BillController {
  constructor(
    private readonly listBills: ListBillsUseCase,
    private readonly getBill: GetBillUseCase,
    private readonly issueBill: IssueBillUseCase,
    private readonly bulkSppUseCase: BulkSppUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-bills.read')
  @ApiOperation({ summary: 'List student and applicant bills' })
  @ApiResponse({ status: 200, type: StudentBillListResponseDto })
  async list(
    @Query() query: ListBillsQueryDto,
  ): Promise<StudentBillListResponseDto> {
    const result = await this.listBills.execute({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      payerUserId: query.payerUserId,
      payerKind: query.payerKind,
      fundId: query.fundId,
      academicYearId: query.academicYearId,
      semesterId: query.semesterId,
      status: query.status,
      overdueOnly: query.overdueOnly,
      isOpeningBalance: query.isOpeningBalance,
      periodYear: query.periodYear,
      periodMonth: query.periodMonth,
      search: query.search,
    })
    return StudentBillListResponseDto.fromDomain(result)
  }

  @Post('bulk-spp')
  @RequirePermissions('finance-bills.create')
  @ApiOperation({
    summary: 'Generate monthly SPP bills idempotently with auto-concessions',
  })
  @ApiResponse({ status: 201, type: BulkSppResponseDto })
  async bulkSpp(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BulkSppRequestDto,
  ): Promise<BulkSppResponseDto> {
    const tz = this.timeZone()
    const result = await this.bulkSppUseCase.execute({
      feeTypeId: dto.feeTypeId,
      academicYearId: dto.academicYearId,
      semesterId: dto.semesterId,
      periodYear: dto.periodYear,
      periodMonth: dto.periodMonth,
      issueDate: dto.issueDate
        ? parseAccountingDate(dto.issueDate, tz)
        : undefined,
      dueDate: dto.dueDate ? parseAccountingDate(dto.dueDate, tz) : null,
      gradeId: dto.gradeId,
      classroomId: dto.classroomId,
      userIds: dto.userIds,
      note: dto.note,
      actorId: user.id,
    })
    return BulkSppResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('finance-bills.read')
  @ApiOperation({ summary: 'Get a single bill with items and adjustments' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: StudentBillResponseDto })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StudentBillResponseDto> {
    return StudentBillResponseDto.fromDomain(await this.getBill.execute(id))
  }

  @Post()
  @RequirePermissions('finance-bills.create')
  @ApiOperation({
    summary:
      'Issue an individual, package, or opening-balance bill for a student or applicant',
  })
  @ApiResponse({ status: 201, type: StudentBillResponseDto })
  async issue(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: IssueBillRequestDto,
  ): Promise<StudentBillResponseDto> {
    const tz = this.timeZone()
    const created = await this.issueBill.execute({
      payerKind: dto.payerKind,
      payerUserId: dto.payerUserId,
      feeTypeId: dto.feeTypeId,
      feePackageId: dto.feePackageId,
      academicYearId: dto.academicYearId,
      semesterId: dto.semesterId,
      periodYear: dto.periodYear,
      periodMonth: dto.periodMonth,
      issueDate: parseAccountingDate(dto.issueDate, tz),
      dueDate: dto.dueDate ? parseAccountingDate(dto.dueDate, tz) : null,
      isOpeningBalance: dto.isOpeningBalance,
      amountCents:
        dto.amount !== undefined ? parseRupiahToCents(dto.amount) : undefined,
      note: dto.note,
      actorId: user.id,
    })
    return StudentBillResponseDto.fromDomain(created)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
