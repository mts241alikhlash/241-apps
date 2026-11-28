import {
  AssessmentItemListResponseDto,
  AssessmentItemResponseDto,
} from './dto/response/assessment-item-response.dto.js'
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
  UseGuards,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger'

import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import { teachingActorOf } from './teaching-actor.js'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'

import { CreateAssessmentItemDto } from './dto/request/create-assessment-item.dto.js'
import { UpdateAssessmentItemDto } from './dto/request/update-assessment-item.dto.js'
import { AssessmentItemQueryDto } from './dto/request/assessment-item-query.dto.js'
import { GetAssessmentItemsUseCase } from '../../application/use-cases/get-assessment-items/get-assessment-items.use-case.js'
import { GetAssessmentItemByIdUseCase } from '../../application/use-cases/get-assessment-item-by-id/get-assessment-item-by-id.use-case.js'
import { CreateAssessmentItemUseCase } from '../../application/use-cases/create-assessment-item/create-assessment-item.use-case.js'
import { UpdateAssessmentItemUseCase } from '../../application/use-cases/update-assessment-item/update-assessment-item.use-case.js'
import { DeleteAssessmentItemUseCase } from '../../application/use-cases/delete-assessment-item/delete-assessment-item.use-case.js'

@ApiTags('Assessment Items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessment-items')
export class AssessmentItemController {
  constructor(
    private readonly getAll: GetAssessmentItemsUseCase,
    private readonly getById: GetAssessmentItemByIdUseCase,
    private readonly createUC: CreateAssessmentItemUseCase,
    private readonly updateUC: UpdateAssessmentItemUseCase,
    private readonly deleteUC: DeleteAssessmentItemUseCase,
  ) {}

  @Get()
  @RequirePermissions('assessment-items.read')
  @ApiOperation({ summary: 'List assessment items' })
  async findAll(
    @Query() q: AssessmentItemQueryDto,
  ): Promise<AssessmentItemListResponseDto> {
    return AssessmentItemListResponseDto.fromDomain(
      await this.getAll.execute(q),
    )
  }

  @Get(':id')
  @RequirePermissions('assessment-items.read')
  @ApiOperation({ summary: 'Get assessment item by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AssessmentItemResponseDto> {
    return AssessmentItemResponseDto.fromDomain(await this.getById.execute(id))
  }

  @Post()
  @RequirePermissions('assessment-items.create')
  @ApiOperation({ summary: 'Create assessment item' })
  async create(
    @Body() dto: CreateAssessmentItemDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AssessmentItemResponseDto> {
    return AssessmentItemResponseDto.fromDomain(
      await this.createUC.execute(dto, teachingActorOf(user)),
    )
  }

  @Patch(':id')
  @RequirePermissions('assessment-items.update')
  @ApiOperation({ summary: 'Update assessment item' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAssessmentItemDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AssessmentItemResponseDto> {
    return AssessmentItemResponseDto.fromDomain(
      await this.updateUC.execute(id, dto, teachingActorOf(user)),
    )
  }

  @Delete(':id')
  @RequirePermissions('assessment-items.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete assessment item' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    await this.deleteUC.execute(id, teachingActorOf(user))
  }
}
