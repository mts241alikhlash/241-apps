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
  Put,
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
import { CreateCategoryUseCase } from '../../application/use-cases/create-category/create-category.use-case.js'
import { DeleteCategoryUseCase } from '../../application/use-cases/delete-category/delete-category.use-case.js'
import { ListCategoriesUseCase } from '../../application/use-cases/list-categories/list-categories.use-case.js'
import { SetCategorySequenceUseCase } from '../../application/use-cases/set-category-sequence/set-category-sequence.use-case.js'
import { UpdateCategoryUseCase } from '../../application/use-cases/update-category/update-category.use-case.js'
import {
  CreateCategoryRequestDto,
  ListCategoriesQueryDto,
  SetCategorySequenceRequestDto,
  UpdateCategoryRequestDto,
} from './dto/category-request.dto.js'
import {
  CategorySequenceResponseDto,
  LetterCategoryResponseDto,
  LetterCategoryWithSequenceResponseDto,
} from './dto/letter-category-response.dto.js'

@ApiTags('Correspondence Categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('correspondence/categories')
export class CategoryController {
  constructor(
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly deleteCategoryUseCase: DeleteCategoryUseCase,
    private readonly setCategorySequenceUseCase: SetCategorySequenceUseCase,
  ) {}

  @Get()
  @RequireAnyPermission(
    'correspondence-categories.read',
    'correspondence-letters.read',
  )
  @ApiOperation({ summary: 'List correspondence letter categories' })
  @ApiResponse({
    status: 200,
    type: [LetterCategoryWithSequenceResponseDto],
  })
  async list(
    @Query() query: ListCategoriesQueryDto,
  ): Promise<LetterCategoryWithSequenceResponseDto[]> {
    const categories = await this.listCategoriesUseCase.execute({
      year: query.year,
      includeInactive: query.includeInactive,
    })
    return categories.map((category) =>
      LetterCategoryWithSequenceResponseDto.fromDomain(category),
    )
  }

  @Post()
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Create a correspondence letter category' })
  @ApiResponse({ status: 201, type: LetterCategoryResponseDto })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCategoryRequestDto,
  ): Promise<LetterCategoryResponseDto> {
    const created = await this.createCategoryUseCase.execute({
      actorId: user.id,
      name: dto.name,
      code: dto.code,
      defaultLayout: dto.defaultLayout,
      numberPattern: dto.numberPattern,
      sequencePadding: dto.sequencePadding,
      description: dto.description,
      isActive: dto.isActive,
      sortOrder: dto.sortOrder,
    })
    return LetterCategoryResponseDto.fromDomain(created)
  }

  @Patch(':id')
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Update a correspondence letter category' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: LetterCategoryResponseDto })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryRequestDto,
  ): Promise<LetterCategoryResponseDto> {
    const updated = await this.updateCategoryUseCase.execute({
      id,
      actorId: user.id,
      name: dto.name,
      code: dto.code,
      defaultLayout: dto.defaultLayout,
      numberPattern: dto.numberPattern,
      sequencePadding: dto.sequencePadding,
      description: dto.description,
      isActive: dto.isActive,
      sortOrder: dto.sortOrder,
    })
    return LetterCategoryResponseDto.fromDomain(updated)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Soft-delete a correspondence letter category' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Category deleted' })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.deleteCategoryUseCase.execute(id, user.id)
  }

  @Put(':id/sequence')
  @RequirePermissions('correspondence-categories.manage')
  @ApiOperation({ summary: 'Set annual starting sequence offset for category' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: CategorySequenceResponseDto })
  async setSequence(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetCategorySequenceRequestDto,
  ): Promise<CategorySequenceResponseDto> {
    const updated = await this.setCategorySequenceUseCase.execute({
      categoryId: id,
      actorId: user.id,
      year: dto.year,
      lastNumber: dto.lastNumber,
    })
    return CategorySequenceResponseDto.fromDomain(updated)
  }
}
