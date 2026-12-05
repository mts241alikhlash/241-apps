import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common'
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
import { ExportBudgetRealizationUseCase } from '../../application/use-cases/export-budget-realization/export-budget-realization.use-case.js'
import { GetBudgetRealizationUseCase } from '../../application/use-cases/get-budget-realization/get-budget-realization.use-case.js'
import { BudgetRealizationResponseDto } from './dto/budget-response.dto.js'

@ApiTags('Finance Budgets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('finance-budgets')
export class BudgetRealizationController {
  constructor(
    private readonly getRealizationUseCase: GetBudgetRealizationUseCase,
    private readonly exportRealizationUseCase: ExportBudgetRealizationUseCase,
  ) {}

  @Get(':id/realization/export')
  @RequirePermissions('finance-budgets.read', 'finance-reports.export')
  @ApiOperation({ summary: 'Export RAPBM cash-basis realization to Excel' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Excel RAPBM realization workbook bytes',
    content: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
        schema: { type: 'string', format: 'binary' },
      },
    },
  })
  async exportRealization(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.exportRealizationUseCase.execute(id)
    res.set({
      'Content-Type': result.mimeType,
      'Content-Length': String(result.buffer.length),
      'Content-Disposition': attachmentDisposition(result.filename),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    })
    return new StreamableFile(result.buffer)
  }

  @Get(':id/realization')
  @RequirePermissions('finance-budgets.read')
  @ApiOperation({ summary: 'Get RAPBM cash-basis realization breakdown' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: BudgetRealizationResponseDto })
  async getRealization(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BudgetRealizationResponseDto> {
    return BudgetRealizationResponseDto.fromDomain(
      await this.getRealizationUseCase.execute(id),
    )
  }
}
