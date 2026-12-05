import { ApiProperty } from '@nestjs/swagger'
import { AgendaSummaryDto } from '../../../agenda/dto/response/agenda.dto.js'
import { AlbumSummaryDto } from '../../../gallery/dto/response/gallery.dto.js'
import { PostSummaryDto } from '../../../post/dto/response/post-detail.dto.js'
import type {
  PublicSearchPageSummary,
  PublicSearchResult,
} from '../../domain/interfaces/public-search.types.js'

export class PublicSearchPageItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty()
  title!: string

  @ApiProperty()
  slug!: string

  @ApiProperty()
  summary!: string

  @ApiProperty()
  publishedAt!: Date

  @ApiProperty()
  updatedAt!: Date

  static fromDomain(domain: PublicSearchPageSummary): PublicSearchPageItemDto {
    const dto = new PublicSearchPageItemDto()
    dto.id = domain.id
    dto.title = domain.title
    dto.slug = domain.slug
    dto.summary = domain.summary
    dto.publishedAt = domain.publishedAt
    dto.updatedAt = domain.updatedAt
    return dto
  }
}

export class PublicSearchResponseDto {
  @ApiProperty({ type: () => PostSummaryDto, isArray: true })
  posts!: PostSummaryDto[]

  @ApiProperty({ type: () => PublicSearchPageItemDto, isArray: true })
  pages!: PublicSearchPageItemDto[]

  @ApiProperty({ type: () => AgendaSummaryDto, isArray: true })
  agendas!: AgendaSummaryDto[]

  @ApiProperty({ type: () => AlbumSummaryDto, isArray: true })
  albums!: AlbumSummaryDto[]

  static fromDomain(domain: PublicSearchResult): PublicSearchResponseDto {
    const dto = new PublicSearchResponseDto()
    dto.posts = domain.posts
    dto.pages = domain.pages.map((page) =>
      PublicSearchPageItemDto.fromDomain(page),
    )
    dto.agendas = domain.agendas
    dto.albums = domain.albums
    return dto
  }
}
