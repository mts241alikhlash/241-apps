import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { CreateDispositionUseCase } from '../../application/use-cases/create-disposition/create-disposition.use-case.js'
import { DeleteDispositionUseCase } from '../../application/use-cases/delete-disposition/delete-disposition.use-case.js'
import { UpdateDispositionUseCase } from '../../application/use-cases/update-disposition/update-disposition.use-case.js'
import {
  CreateDispositionRequestDto,
  UpdateDispositionRequestDto,
} from './dto/disposition-request.dto.js'
import { DispositionResponseDto } from './dto/disposition-response.dto.js'

@ApiTags('Correspondence Dispositions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence')
export class DispositionController {
  constructor(
    private readonly createUseCase: CreateDispositionUseCase,
    private readonly updateUseCase: UpdateDispositionUseCase,
    private readonly deleteUseCase: DeleteDispositionUseCase,
  ) {}

  @Post('incoming-letters/:id/dispositions')
  @RequirePermissions('correspondence-dispositions.manage')
  @ApiOperation({ summary: 'Assign a disposition on an incoming letter' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 201, type: DispositionResponseDto })
  async create(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) incomingLetterId: string,
    @Body() dto: CreateDispositionRequestDto,
  ): Promise<DispositionResponseDto> {
    const created = await this.createUseCase.execute({
      incomingLetterId,
      actorId: user.id,
      assigneeUserId: dto.assigneeUserId,
      assigneeName: dto.assigneeName,
      assigneePosition: dto.assigneePosition,
      instruction: dto.instruction,
      dueDate: dto.dueDate,
    })
    return DispositionResponseDto.fromDomain(created)
  }

  @Patch('dispositions/:id')
  @RequirePermissions('correspondence-dispositions.manage')
  @ApiOperation({
    summary: 'Update disposition instruction, due date, or status as manager',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: DispositionResponseDto })
  async update(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDispositionRequestDto,
  ): Promise<DispositionResponseDto> {
    const updated = await this.updateUseCase.execute({
      id,
      actorId: user.id,
      instruction: dto.instruction,
      dueDate: dto.dueDate,
      status: dto.status,
      completionNote: dto.completionNote,
    })
    return DispositionResponseDto.fromDomain(updated)
  }

  @Delete('dispositions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('correspondence-dispositions.manage')
  @ApiOperation({ summary: 'Soft-delete a disposition' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Disposition deleted' })
  async remove(
    @CurrentUser() user: Pick<AuthenticatedUser, 'id'>,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteUseCase.execute(id, user.id)
  }
}
