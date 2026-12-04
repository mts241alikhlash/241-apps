import type { AgendaSummaryDto } from '../../../agenda/dto/response/agenda.dto.js'
import type { AlbumSummaryDto } from '../../../gallery/dto/response/gallery.dto.js'
import type { PostSummaryDto } from '../../../post/dto/response/post-detail.dto.js'

export interface PublicSearchPageSummary {
  id: string
  title: string
  slug: string
  summary: string
  publishedAt: Date
  updatedAt: Date
}

export interface PublicSearchResult {
  posts: PostSummaryDto[]
  pages: PublicSearchPageSummary[]
  agendas: AgendaSummaryDto[]
  albums: AlbumSummaryDto[]
}
