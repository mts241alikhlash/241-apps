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
import { parseRupiahToCents } from '../../../shared/domain/money.policy.js'
import { GetJournalUseCase } from '../../application/use-cases/get-journal/get-journal.use-case.js'
import { ListJournalsUseCase } from '../../application/use-cases/list-journals/list-journals.use-case.js'
import { PostManualJournalUseCase } from '../../application/use-cases/post-manual-journal/post-manual-journal.use-case.js'
import { PostOpeningBalanceUseCase } from '../../application/use-cases/post-opening-balance/post-opening-balance.use-case.js'
import { ReverseJournalUseCase } from '../../application/use-cases/reverse-journal/reverse-journal.use-case.js'
import { parseAccountingDate } from '../../domain/policies/accounting-date.policy.js'
import {
  ListJournalsQueryDto,
  PostManualJournalRequestDto,
  PostOpeningBalanceRequestDto,
  ReverseJournalRequestDto,
} from './dto/journal-request.dto.js'
import {
  JournalEntryResponseDto,
  JournalListResponseDto,
} from './dto/journal-response.dto.js'

@ApiTags('Finance Journals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-journals')
export class JournalController {
  constructor(
    private readonly listJournals: ListJournalsUseCase,
    private readonly getJournal: GetJournalUseCase,
    private readonly postManualJournal: PostManualJournalUseCase,
    private readonly postOpeningBalanceUseCase: PostOpeningBalanceUseCase,
    private readonly reverseJournalUseCase: ReverseJournalUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @RequirePermissions('finance-journals.read')
  @ApiOperation({ summary: 'List journal entries with pagination and filters' })
  @ApiResponse({ status: 200, type: JournalListResponseDto })
  async list(
    @Query() query: ListJournalsQueryDto,
  ): Promise<JournalListResponseDto> {
    const timeZone = this.timeZone()
    const result = await this.listJournals.execute({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, timeZone)
        : undefined,
      toDate: query.toDate
        ? parseAccountingDate(query.toDate, timeZone)
        : undefined,
      sourceType: query.sourceType,
      status: query.status,
      fundId: query.fundId,
      accountId: query.accountId,
    })
    return JournalListResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('finance-journals.read')
  @ApiOperation({ summary: 'Get a single journal entry with lines' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: JournalEntryResponseDto })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<JournalEntryResponseDto> {
    const entry = await this.getJournal.execute(id)
    return JournalEntryResponseDto.fromDomain(entry)
  }

  @Post('opening-balance')
  @RequirePermissions('finance-journals.manage')
  @ApiOperation({
    summary:
      'Post opening balance journal with auto-generated 3101/3201 equity offsets',
  })
  @ApiResponse({ status: 201, type: JournalEntryResponseDto })
  async postOpeningBalance(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PostOpeningBalanceRequestDto,
  ): Promise<JournalEntryResponseDto> {
    const posted = await this.postOpeningBalanceUseCase.execute({
      entryDate: parseAccountingDate(dto.entryDate, this.timeZone()),
      description: dto.description,
      actorId: user.id,
      lines: dto.lines.map((line) => ({
        accountId: line.accountId,
        fundId: line.fundId,
        debitCents: parseRupiahToCents(line.debit ?? 0),
        creditCents: parseRupiahToCents(line.credit ?? 0),
        memo: line.memo,
      })),
    })
    return JournalEntryResponseDto.fromDomain(posted)
  }

  @Post()
  @RequirePermissions('finance-journals.manage')
  @ApiOperation({ summary: 'Post a manual/adjustment double-entry journal' })
  @ApiResponse({ status: 201, type: JournalEntryResponseDto })
  async postManual(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PostManualJournalRequestDto,
  ): Promise<JournalEntryResponseDto> {
    const posted = await this.postManualJournal.execute({
      entryDate: parseAccountingDate(dto.entryDate, this.timeZone()),
      description: dto.description,
      actorId: user.id,
      lines: dto.lines.map((line) => ({
        accountId: line.accountId,
        fundId: line.fundId,
        categoryId: line.categoryId,
        debitCents: parseRupiahToCents(line.debit ?? 0),
        creditCents: parseRupiahToCents(line.credit ?? 0),
        memo: line.memo,
      })),
    })
    return JournalEntryResponseDto.fromDomain(posted)
  }

  @Post(':id/reverse')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('finance-journals.manage')
  @ApiOperation({ summary: 'Reverse a posted journal entry' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: JournalEntryResponseDto })
  async reverse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReverseJournalRequestDto,
  ): Promise<JournalEntryResponseDto> {
    const reversal = await this.reverseJournalUseCase.execute({
      journalEntryId: id,
      reason: dto.reason,
      reversalDate: dto.reversalDate
        ? parseAccountingDate(dto.reversalDate, this.timeZone())
        : undefined,
      actorId: user.id,
    })
    return JournalEntryResponseDto.fromDomain(reversal)
  }

  private timeZone(): string {
    return this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
  }
}
