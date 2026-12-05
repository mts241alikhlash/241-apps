import { Injectable } from '@nestjs/common'
import { toPlainSummary } from '@mts241alikhlash/nest-core/helpers'
import { IAgendaRepository } from '../../agenda/domain/interfaces/agenda-repository.interface.js'
import { toPublicAgenda } from '../../agenda/infrastructure/mappers/agenda.mapper.js'
import { IGalleryRepository } from '../../gallery/domain/interfaces/gallery-repository.interface.js'
import { toPublicAlbumSummary } from '../../gallery/infrastructure/mappers/gallery.mapper.js'
import { IPageRepository } from '../../page/domain/interfaces/page-repository.interface.js'
import { IPostRepository } from '../../post/domain/interfaces/post-repository.interface.js'
import { toPublicSummary } from '../../post/infrastructure/mappers/post.mapper.js'
import type { PublicSearchResult } from '../domain/interfaces/public-search.types.js'

const MIN_SEARCH_QUERY_LENGTH = 2
const SEARCH_LIMIT_PER_GROUP = 5

@Injectable()
export class SearchPublicPortalUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly pageRepository: IPageRepository,
    private readonly agendaRepository: IAgendaRepository,
    private readonly galleryRepository: IGalleryRepository,
  ) {}

  async execute(
    rawQuery?: string,
    now: Date = new Date(),
  ): Promise<PublicSearchResult> {
    const query = rawQuery?.trim() ?? ''
    if (query.length < MIN_SEARCH_QUERY_LENGTH) {
      return { posts: [], pages: [], agendas: [], albums: [] }
    }

    const [posts, pages, agendas, albums] = await Promise.all([
      this.postRepository.searchPublic(query, SEARCH_LIMIT_PER_GROUP, now),
      this.pageRepository.searchPublic(query, SEARCH_LIMIT_PER_GROUP, now),
      this.agendaRepository.searchPublic(query, SEARCH_LIMIT_PER_GROUP, now),
      this.galleryRepository.searchPublicAlbums(
        query,
        SEARCH_LIMIT_PER_GROUP,
        now,
      ),
    ])

    return {
      posts: posts.map(toPublicSummary),
      pages: pages.map((page) => ({
        id: page.id,
        title: page.title,
        slug: page.slug,
        summary: firstNonBlank(page.metaDescription, toPlainSummary(page.body)),
        publishedAt: page.publishedAt!,
        updatedAt: page.updatedAt,
      })),
      agendas: agendas.map(toPublicAgenda),
      albums: albums.map(toPublicAlbumSummary),
    }
  }
}

function firstNonBlank(override: string | null, fallback: string): string {
  const trimmed = override?.trim()
  return trimmed !== undefined && trimmed.length > 0 ? trimmed : fallback
}
