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
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import {
  RequireAnyPermission,
  RequirePermissions,
} from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { CreateTemplateUseCase } from '../../application/use-cases/create-template/create-template.use-case.js'
import { DeleteTemplateUseCase } from '../../application/use-cases/delete-template/delete-template.use-case.js'
import { DuplicateTemplateUseCase } from '../../application/use-cases/duplicate-template/duplicate-template.use-case.js'
import { GetTemplateUseCase } from '../../application/use-cases/get-template/get-template.use-case.js'
import { ListTemplatesUseCase } from '../../application/use-cases/list-templates/list-templates.use-case.js'
import { UpdateTemplateUseCase } from '../../application/use-cases/update-template/update-template.use-case.js'
import { toDecreeSectionsDomain } from './dto/decree-sections.dto.js'
import { LetterTemplateResponseDto } from './dto/letter-template-response.dto.js'
import {
  CreateTemplateRequestDto,
  ListTemplatesQueryDto,
  UpdateTemplateRequestDto,
} from './dto/template-request.dto.js'

@ApiTags('Correspondence Templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/templates')
export class TemplateController {
  constructor(
    private readonly listTemplatesUseCase: ListTemplatesUseCase,
    private readonly getTemplateUseCase: GetTemplateUseCase,
    private readonly createTemplateUseCase: CreateTemplateUseCase,
    private readonly updateTemplateUseCase: UpdateTemplateUseCase,
    private readonly deleteTemplateUseCase: DeleteTemplateUseCase,
    private readonly duplicateTemplateUseCase: DuplicateTemplateUseCase,
  ) {}

  @Get()
  @RequireAnyPermission(
    'correspondence-categories.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'List correspondence letter templates' })
  @ApiResponse({ status: 200, type: [LetterTemplateResponseDto] })
  async list(
    @Query() query: ListTemplatesQueryDto,
  ): Promise<LetterTemplateResponseDto[]> {
    const templates = await this.listTemplatesUseCase.execute({
      categoryId: query.categoryId,
      layoutType: query.layoutType,
      includeInactive: query.includeInactive,
      search: query.search,
    })
    return templates.map((template) =>
      LetterTemplateResponseDto.fromDomain(template),
    )
  }

  @Get(':id')
  @RequireAnyPermission(
    'correspondence-categories.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'Get correspondence letter template detail' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: LetterTemplateResponseDto })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LetterTemplateResponseDto> {
    const template = await this.getTemplateUseCase.execute(id)
    return LetterTemplateResponseDto.fromDomain(template)
  }

  @Post()
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Create a correspondence letter template' })
  @ApiResponse({ status: 201, type: LetterTemplateResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTemplateRequestDto,
  ): Promise<LetterTemplateResponseDto> {
    const created = await this.createTemplateUseCase.execute({
      actorId: user.id,
      categoryId: dto.categoryId,
      name: dto.name,
      layoutType: dto.layoutType,
      entitySource: dto.entitySource,
      defaultSubject: dto.defaultSubject,
      defaultAttachmentLabel: dto.defaultAttachmentLabel,
      showRecipientBlock: dto.showRecipientBlock,
      defaultRecipientHtml: dto.defaultRecipientHtml,
      showBasmalah: dto.showBasmalah,
      showHijriDate: dto.showHijriDate,
      showClosingMotto: dto.showClosingMotto,
      bodyHtml: dto.bodyHtml,
      decreeSections: toDecreeSectionsDomain(dto.decreeSections),
      hasAppendix: dto.hasAppendix,
      appendixTitle: dto.appendixTitle,
      appendixHtml: dto.appendixHtml,
      isActive: dto.isActive,
    })
    return LetterTemplateResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Update a correspondence letter template' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: LetterTemplateResponseDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTemplateRequestDto,
  ): Promise<LetterTemplateResponseDto> {
    const updated = await this.updateTemplateUseCase.execute({
      id,
      actorId: user.id,
      categoryId: dto.categoryId,
      name: dto.name,
      layoutType: dto.layoutType,
      entitySource: dto.entitySource,
      defaultSubject: dto.defaultSubject,
      defaultAttachmentLabel: dto.defaultAttachmentLabel,
      showRecipientBlock: dto.showRecipientBlock,
      defaultRecipientHtml: dto.defaultRecipientHtml,
      showBasmalah: dto.showBasmalah,
      showHijriDate: dto.showHijriDate,
      showClosingMotto: dto.showClosingMotto,
      bodyHtml: dto.bodyHtml,
      decreeSections: toDecreeSectionsDomain(dto.decreeSections),
      hasAppendix: dto.hasAppendix,
      appendixTitle: dto.appendixTitle,
      appendixHtml: dto.appendixHtml,
      isActive: dto.isActive,
    })
    return LetterTemplateResponseDto.fromDomain(updated)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Soft-delete a correspondence letter template' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Template deleted' })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteTemplateUseCase.execute(id, user.id)
  }

  @Post(':id/duplicate')
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Duplicate a correspondence letter template' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: LetterTemplateResponseDto })
  async duplicate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LetterTemplateResponseDto> {
    const duplicated = await this.duplicateTemplateUseCase.execute(id, user.id)
    return LetterTemplateResponseDto.fromDomain(duplicated)
  }
}
