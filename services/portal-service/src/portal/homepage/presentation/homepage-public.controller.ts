import { Controller, Get, Query } from '@nestjs/common'
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger'
import { PublicSearchQueryDto } from '../dto/request/public-search-query.dto.js'
import { HomepageResponseDto } from '../dto/response/homepage-response.dto.js'
import { PageMetaDto, SitemapEntryDto } from '../dto/response/page-meta.dto.js'
import { PublicSearchResponseDto } from '../dto/response/public-search-response.dto.js'
import { GetHomepageUseCase } from '../use-cases/get-homepage.use-case.js'
import { GetPageMetaUseCase } from '../use-cases/get-page-meta.use-case.js'
import { GetSitemapUseCase } from '../use-cases/get-sitemap.use-case.js'
import { SearchPublicPortalUseCase } from '../use-cases/search-public-portal.use-case.js'
import { PortalPublic } from '../../shared/decorators/portal-public.decorator.js'

@ApiTags('Portal — Public')
@Controller('portal/public/homepage')
export class HomepagePublicController {
  constructor(private readonly getHomepageUseCase: GetHomepageUseCase) {}

  @Get()
  @PortalPublic()
  @ApiOperation({
    summary: 'Everything the public homepage renders, in one round trip',
  })
  @ApiResponse({ status: 200, type: HomepageResponseDto })
  async get(): Promise<HomepageResponseDto> {
    return this.getHomepageUseCase.execute()
  }
}

@ApiTags('Portal — Public')
@Controller('portal/public')
export class PortalDiscoveryController {
  constructor(
    private readonly getPageMetaUseCase: GetPageMetaUseCase,
    private readonly getSitemapUseCase: GetSitemapUseCase,
    private readonly searchPublicPortalUseCase: SearchPublicPortalUseCase,
  ) {}

  @Get('search')
  @PortalPublic()
  @ApiOperation({
    summary: 'Search across published posts, pages, agendas, and albums',
  })
  @ApiResponse({ status: 200, type: PublicSearchResponseDto })
  async search(
    @Query() query: PublicSearchQueryDto,
  ): Promise<PublicSearchResponseDto> {
    return PublicSearchResponseDto.fromDomain(
      await this.searchPublicPortalUseCase.execute(query.q),
    )
  }

  @Get('meta')
  @PortalPublic()
  @ApiQuery({ name: 'path', example: '/berita/juara-1-olimpiade' })
  @ApiOperation({ summary: 'Link-preview metadata for a public portal path' })
  @ApiResponse({ status: 200, type: PageMetaDto })
  @ApiResponse({
    status: 404,
    description: 'Resolves to nothing public — caller falls back to defaults',
  })
  async meta(@Query('path') path: string): Promise<PageMetaDto> {
    return this.getPageMetaUseCase.execute(path ?? '/')
  }

  @Get('sitemap')
  @PortalPublic()
  @ApiOperation({
    summary: 'Every publicly visible item with its lastModified',
  })
  @ApiResponse({ status: 200, type: [SitemapEntryDto] })
  async sitemap(): Promise<SitemapEntryDto[]> {
    return this.getSitemapUseCase.execute()
  }
}
