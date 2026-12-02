import {
  ReportCardDetailResponseDto,
  ReportCardListResponseDto,
  ReportCardResponseDto,
} from './dto/response/report-card-response.dto.js'
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common'
import type { Response } from 'express'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'

import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'

import { UnpublishClassReportCardResponseDto } from './dto/response/unpublish-class-report-card-response.dto.js'
import { UnpublishClassReportCardsUseCase } from '../../application/use-cases/unpublish-class-report-cards/unpublish-class-report-cards.use-case.js'
import { PublishClassReportCardResponseDto } from './dto/response/publish-class-report-card-response.dto.js'
import { PublishClassReportCardsUseCase } from '../../application/use-cases/publish-class-report-cards/publish-class-report-cards.use-case.js'
import { BulkGenerateReportCardDto } from './dto/request/bulk-generate-report-card.dto.js'
import { BulkGenerateReportCardResponseDto } from './dto/response/bulk-generate-report-card-response.dto.js'
import { GenerateReportCardDto } from './dto/request/generate-report-card.dto.js'
import { ReportCardQueryDto } from './dto/request/report-card-query.dto.js'
import { UpdateReportCardDto } from './dto/request/update-report-card.dto.js'
import { DeleteReportCardUseCase } from '../../application/use-cases/delete-report-card/delete-report-card.use-case.js'
import { BulkGenerateReportCardsUseCase } from '../../application/use-cases/bulk-generate-report-cards/bulk-generate-report-cards.use-case.js'
import { GenerateReportCardUseCase } from '../../application/use-cases/generate-report-card/generate-report-card.use-case.js'
import { GetReportCardByIdUseCase } from '../../application/use-cases/get-report-card-by-id/get-report-card-by-id.use-case.js'
import { GetReportCardsUseCase } from '../../application/use-cases/get-report-cards/get-report-cards.use-case.js'
import { GetMyReportCardsUseCase } from '../../application/use-cases/get-my-report-cards/get-my-report-cards.use-case.js'
import { GetReportCardDetailUseCase } from '../../application/use-cases/get-report-card-detail/get-report-card-detail.use-case.js'
import { GetMyReportCardDetailUseCase } from '../../application/use-cases/get-my-report-card-detail/get-my-report-card-detail.use-case.js'
import { PublishReportCardUseCase } from '../../application/use-cases/publish-report-card/publish-report-card.use-case.js'
import { UpdateReportCardUseCase } from '../../application/use-cases/update-report-card/update-report-card.use-case.js'
import { ExportReportCardPdfUseCase } from '../../application/use-cases/export-report-card-pdf/export-report-card-pdf.use-case.js'

@ApiTags('ReportCards')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('student-report-cards')
export class ReportCardController {
  constructor(
    private readonly getReportCardsService: GetReportCardsUseCase,
    private readonly getMyReportCardsService: GetMyReportCardsUseCase,
    private readonly getReportCardByIdService: GetReportCardByIdUseCase,
    private readonly getReportCardDetailService: GetReportCardDetailUseCase,
    private readonly getMyReportCardDetailService: GetMyReportCardDetailUseCase,
    private readonly generateReportCardService: GenerateReportCardUseCase,
    private readonly bulkGenerateReportCardsService: BulkGenerateReportCardsUseCase,
    private readonly updateReportCardService: UpdateReportCardUseCase,
    private readonly publishReportCardService: PublishReportCardUseCase,
    private readonly publishClassReportCardsService: PublishClassReportCardsUseCase,
    private readonly unpublishClassReportCardsService: UnpublishClassReportCardsUseCase,
    private readonly deleteReportCardService: DeleteReportCardUseCase,
    private readonly exportReportCardPdfService: ExportReportCardPdfUseCase,
  ) {}

  @Get()
  @RequirePermissions('report-cards.read')
  @ApiOperation({ summary: 'List reportCards (paginated, filterable)' })
  async findAll(
    @Query() query: ReportCardQueryDto,
  ): Promise<ReportCardListResponseDto> {
    return ReportCardListResponseDto.fromDomain(
      await this.getReportCardsService.execute(query),
    )
  }

  @Get('me')
  @RequirePermissions('report-cards.read-own')
  @ApiOperation({
    summary: 'Your own published report cards — no user parameter exists',
  })
  async findMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ReportCardQueryDto,
  ): Promise<ReportCardListResponseDto> {
    return ReportCardListResponseDto.fromDomain(
      await this.getMyReportCardsService.execute(query, user.id),
    )
  }

  @Get('me/:id/detail')
  @RequirePermissions('report-cards.read-own')
  @ApiOperation({
    summary: 'Your own published report card, with its attendance',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  async findMyDetail(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ReportCardDetailResponseDto> {
    return ReportCardDetailResponseDto.fromDomain(
      await this.getMyReportCardDetailService.execute(id, user.id),
    )
  }

  @Get(':id/detail')
  @RequirePermissions('report-cards.read')
  @ApiOperation({
    summary: "Any student's report card, with its attendance",
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  async findDetail(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ReportCardDetailResponseDto> {
    return ReportCardDetailResponseDto.fromDomain(
      await this.getReportCardDetailService.execute(id),
    )
  }

  @Get(':id')
  @RequirePermissions('report-cards.read')
  @ApiOperation({ summary: 'Get reportCard by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ReportCardResponseDto> {
    return ReportCardResponseDto.fromDomain(
      await this.getReportCardByIdService.execute(id),
    )
  }

  @Post('generate')
  @RequirePermissions('report-cards.create')
  @ApiOperation({ summary: 'Generate reportCard for a student' })
  async generate(
    @Body() dto: GenerateReportCardDto,
  ): Promise<ReportCardResponseDto> {
    return ReportCardResponseDto.fromDomain(
      await this.generateReportCardService.execute(dto),
    )
  }

  @Post('generate/bulk')
  @RequirePermissions('report-cards.create')
  @ApiOperation({
    summary: 'Generate report cards for every active enrollment in a classroom',
    description:
      'Published cards are left untouched and reported as skipped, so one issued report does not block the rest of the class.',
  })
  @ApiResponse({ status: 201, type: BulkGenerateReportCardResponseDto })
  async bulkGenerate(
    @Body() dto: BulkGenerateReportCardDto,
  ): Promise<BulkGenerateReportCardResponseDto> {
    return this.bulkGenerateReportCardsService.execute(dto)
  }

  @Patch(':id')
  @RequirePermissions('report-cards.update')
  @ApiOperation({ summary: 'Update reportCard details' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportCardDto,
  ): Promise<ReportCardResponseDto> {
    return ReportCardResponseDto.fromDomain(
      await this.updateReportCardService.execute(id, dto),
    )
  }

  @Post('publish/bulk')
  @RequirePermissions('report-cards.publish')
  @ApiOperation({
    summary: 'Publish every report card in a classroom',
    description:
      'Recomputes drafts from current scores, then publishes the ones that have scores. Cards already published are left untouched.',
  })
  @ApiResponse({ status: 201, type: PublishClassReportCardResponseDto })
  async publishClass(
    @Body() dto: BulkGenerateReportCardDto,
  ): Promise<PublishClassReportCardResponseDto> {
    return this.publishClassReportCardsService.execute(dto)
  }

  @Post('unpublish/bulk')
  @RequirePermissions('report-cards.publish')
  @ApiOperation({
    summary: 'Unpublish every published report card in a classroom',
    description:
      'Returns published cards to draft and discards their frozen print snapshot.',
  })
  @ApiResponse({ status: 201, type: UnpublishClassReportCardResponseDto })
  async unpublishClass(
    @Body() dto: BulkGenerateReportCardDto,
  ): Promise<UnpublishClassReportCardResponseDto> {
    return this.unpublishClassReportCardsService.execute(dto)
  }

  @Patch(':id/publish')
  @RequirePermissions('report-cards.publish')
  @ApiOperation({ summary: 'Publish a reportCard' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async publish(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ReportCardResponseDto> {
    return ReportCardResponseDto.fromDomain(
      await this.publishReportCardService.execute(id),
    )
  }

  @Delete(':id')
  @RequirePermissions('report-cards.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a reportCard' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.deleteReportCardService.execute(id)
  }

  @Get(':id/export')
  @RequirePermissions('report-cards.read')
  @ApiOperation({ summary: 'Export reportCard as PDF' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async exportPdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const pdfBuffer = await this.exportReportCardPdfService.execute(id)

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=rapor-${id}.pdf`,
      'Content-Length': pdfBuffer.length,
    })

    res.end(pdfBuffer)
  }
}
