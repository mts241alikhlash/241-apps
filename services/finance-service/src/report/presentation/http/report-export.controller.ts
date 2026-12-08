import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  StreamableFile,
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
import type { Response } from 'express'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { attachmentDisposition } from '../../../core/http/content-disposition.js'
import { parseAccountingDate } from '../../../core/time/parse-accounting-date.js'
import { ExportReportUseCase } from '../../application/use-cases/export-report/export-report.use-case.js'
import { REPORT_TYPES } from '../../domain/entities/report.entity.js'
import { ExportReportQueryDto } from './dto/report-query.dto.js'

@ApiTags('Finance Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-reports')
export class ReportExportController {
  constructor(
    private readonly exportReportUseCase: ExportReportUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get(':reportType/export')
  @RequirePermissions('finance-reports.export')
  @ApiOperation({ summary: 'Export financial report to Excel' })
  @ApiParam({ name: 'reportType', enum: REPORT_TYPES })
  @ApiResponse({
    status: 200,
    description: 'Excel report workbook bytes',
    content: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async exportReport(
    @Param('reportType') reportType: string,
    @Query() query: ExportReportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const result = await this.exportReportUseCase.execute({
      reportType,
      format: query.format,
      fromDate: query.fromDate
        ? parseAccountingDate(query.fromDate, timeZone)
        : undefined,
      toDate: query.toDate
        ? parseAccountingDate(query.toDate, timeZone)
        : undefined,
      asOfDate: query.asOfDate
        ? parseAccountingDate(query.asOfDate, timeZone)
        : undefined,
      cashAccountId: query.cashAccountId,
      fundId: query.fundId,
      accountId: query.accountId,
      payerKind: query.payerKind,
      studentStatus: query.studentStatus,
      academicYearId: query.academicYearId,
      semesterId: query.semesterId,
      overdueOnly: query.overdueOnly,
      search: query.search,
      isActive: query.isActive,
    })

    res.set({
      'Content-Type': result.mimeType,
      'Content-Length': String(result.buffer.length),
      'Content-Disposition': attachmentDisposition(result.filename),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    return new StreamableFile(result.buffer)
  }
}
