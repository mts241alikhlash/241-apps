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
import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import { toDecreeSectionsDomain } from '../../../template/presentation/http/dto/decree-sections.dto.js'
import { CreateOutgoingLetterUseCase } from '../../application/use-cases/create-outgoing-letter/create-outgoing-letter.use-case.js'
import { DeleteOutgoingLetterUseCase } from '../../application/use-cases/delete-outgoing-letter/delete-outgoing-letter.use-case.js'
import { DuplicateOutgoingLetterUseCase } from '../../application/use-cases/duplicate-outgoing-letter/duplicate-outgoing-letter.use-case.js'
import { GetOutgoingLetterUseCase } from '../../application/use-cases/get-outgoing-letter/get-outgoing-letter.use-case.js'
import { IssueOutgoingLetterUseCase } from '../../application/use-cases/issue-outgoing-letter/issue-outgoing-letter.use-case.js'
import { ListOutgoingLettersUseCase } from '../../application/use-cases/list-outgoing-letters/list-outgoing-letters.use-case.js'
import { ReserveOutgoingLetterUseCase } from '../../application/use-cases/reserve-outgoing-letter/reserve-outgoing-letter.use-case.js'
import { UpdateOutgoingLetterUseCase } from '../../application/use-cases/update-outgoing-letter/update-outgoing-letter.use-case.js'
import { VoidOutgoingLetterUseCase } from '../../application/use-cases/void-outgoing-letter/void-outgoing-letter.use-case.js'
import type { OutgoingLetterCaller } from '../../domain/entities/outgoing-letter.entity.js'
import {
  CreateOutgoingLetterRequestDto,
  ListOutgoingLettersQueryDto,
  ReserveOutgoingLetterRequestDto,
  VoidOutgoingLetterRequestDto,
} from './dto/outgoing-letter-request.dto.js'
import { UpdateOutgoingLetterRequestDto } from './dto/update-outgoing-letter-request.dto.js'
import {
  OutgoingLetterListResponseDto,
  OutgoingLetterResponseDto,
} from './dto/outgoing-letter-response.dto.js'

interface OutgoingLetterRequestUser {
  id: string
  permissions?: string[]
}

function toCaller(user: OutgoingLetterRequestUser): OutgoingLetterCaller {
  return { id: user.id, permissions: user.permissions ?? [] }
}

@ApiTags('Correspondence Outgoing Letters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/outgoing-letters')
export class OutgoingLetterController {
  constructor(
    private readonly listUseCase: ListOutgoingLettersUseCase,
    private readonly getUseCase: GetOutgoingLetterUseCase,
    private readonly createUseCase: CreateOutgoingLetterUseCase,
    private readonly reserveUseCase: ReserveOutgoingLetterUseCase,
    private readonly updateUseCase: UpdateOutgoingLetterUseCase,
    private readonly issueUseCase: IssueOutgoingLetterUseCase,
    private readonly voidUseCase: VoidOutgoingLetterUseCase,
    private readonly duplicateUseCase: DuplicateOutgoingLetterUseCase,
    private readonly deleteUseCase: DeleteOutgoingLetterUseCase,
  ) {}

  @Get()
  @RequirePermissions('correspondence-letters.read')
  @ApiOperation({ summary: 'List outgoing letters (paginated)' })
  @ApiResponse({ status: 200, type: OutgoingLetterListResponseDto })
  async list(
    @Query() query: ListOutgoingLettersQueryDto,
  ): Promise<OutgoingLetterListResponseDto> {
    const result = await this.listUseCase.execute({
      page: query.page,
      limit: query.limit,
      year: query.year,
      categoryId: query.categoryId,
      status: query.status,
      search: query.search,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    })
    return OutgoingLetterListResponseDto.fromDomain(result)
  }

  @Get(':id')
  @RequirePermissions('correspondence-letters.read')
  @ApiOperation({ summary: 'Get outgoing letter detail' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: OutgoingLetterResponseDto })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OutgoingLetterResponseDto> {
    return OutgoingLetterResponseDto.fromDomain(
      await this.getUseCase.execute(id),
    )
  }

  @Post()
  @RequirePermissions('correspondence-letters.create')
  @ApiOperation({
    summary: 'Create a draft or immediately issued outgoing letter',
  })
  @ApiResponse({ status: 201, type: OutgoingLetterResponseDto })
  async create(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Body() dto: CreateOutgoingLetterRequestDto,
  ): Promise<OutgoingLetterResponseDto> {
    const created = await this.createUseCase.execute({
      ...dto,
      caller: toCaller(user),
      decreeSections: toDecreeSectionsDomain(dto.decreeSections),
    })
    return OutgoingLetterResponseDto.fromDomain(created)
  }

  @Post('reserve')
  @RequirePermissions('correspondence-letters.create')
  @ApiOperation({ summary: 'Reserve an outgoing letter number atomically' })
  @ApiResponse({ status: 201, type: OutgoingLetterResponseDto })
  async reserve(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Body() dto: ReserveOutgoingLetterRequestDto,
  ): Promise<OutgoingLetterResponseDto> {
    const reserved = await this.reserveUseCase.execute({
      ...dto,
      actorId: user.id,
    })
    return OutgoingLetterResponseDto.fromDomain(reserved)
  }

  @Patch(':id')
  @RequirePermissions('correspondence-letters.update')
  @ApiOperation({ summary: 'Update a draft or reserved outgoing letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: OutgoingLetterResponseDto })
  async update(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOutgoingLetterRequestDto,
  ): Promise<OutgoingLetterResponseDto> {
    const updated = await this.updateUseCase.execute({
      ...dto,
      id,
      caller: toCaller(user),
      decreeSections: toDecreeSectionsDomain(dto.decreeSections),
    })
    return OutgoingLetterResponseDto.fromDomain(updated)
  }

  @Post(':id/issue')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('correspondence-letters.create')
  @ApiOperation({ summary: 'Issue a draft or reserved outgoing letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: OutgoingLetterResponseDto })
  async issue(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OutgoingLetterResponseDto> {
    return OutgoingLetterResponseDto.fromDomain(
      await this.issueUseCase.execute(id, toCaller(user)),
    )
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('correspondence-letters.void')
  @ApiOperation({ summary: 'Void a reserved or issued outgoing letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: OutgoingLetterResponseDto })
  async void(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidOutgoingLetterRequestDto,
  ): Promise<OutgoingLetterResponseDto> {
    return OutgoingLetterResponseDto.fromDomain(
      await this.voidUseCase.execute({
        id,
        actorId: user.id,
        voidReason: dto.voidReason,
      }),
    )
  }

  @Post(':id/duplicate')
  @RequirePermissions('correspondence-letters.create')
  @ApiOperation({ summary: 'Duplicate an outgoing letter into a fresh draft' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: OutgoingLetterResponseDto })
  async duplicate(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OutgoingLetterResponseDto> {
    return OutgoingLetterResponseDto.fromDomain(
      await this.duplicateUseCase.execute(id, toCaller(user)),
    )
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('correspondence-letters.delete')
  @ApiOperation({ summary: 'Soft-delete a draft outgoing letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Outgoing letter deleted' })
  async remove(
    @CurrentUser() user: OutgoingLetterRequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteUseCase.execute(id, user.id)
  }
}
