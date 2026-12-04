import { Test, TestingModule } from '@nestjs/testing'
import { IAgendaRepository } from '../../agenda/domain/interfaces/agenda-repository.interface.js'
import { PrismaAgendaRepository } from '../../agenda/infrastructure/persistence/prisma-agenda.repository.js'
import { IGalleryRepository } from '../../gallery/domain/interfaces/gallery-repository.interface.js'
import { PrismaGalleryRepository } from '../../gallery/infrastructure/persistence/prisma-gallery.repository.js'
import { IPageRepository } from '../../page/domain/interfaces/page-repository.interface.js'
import { PrismaPageRepository } from '../../page/infrastructure/persistence/prisma-page.repository.js'
import { ContentStatus } from '../../post/domain/enums/content-status.enum.js'
import { PostType } from '../../post/domain/enums/post-type.enum.js'
import { IPostRepository } from '../../post/domain/interfaces/post-repository.interface.js'
import { PrismaPostRepository } from '../../post/infrastructure/persistence/prisma-post.repository.js'
import { PortalCacheService } from '../../shared/services/portal-cache.service.js'
import { SearchPublicPortalUseCase } from './search-public-portal.use-case.js'

const NOW = new Date('2026-12-04T08:00:00.000Z')
const AUTHOR_ID = '11111111-1111-4111-8111-111111111111'
const cacheMock = { invalidate: vi.fn(), get: vi.fn(), set: vi.fn() }

describe('SearchPublicPortalUseCase', () => {
  let useCase: SearchPublicPortalUseCase
  const postRepository = { searchPublic: vi.fn() }
  const pageRepository = { searchPublic: vi.fn() }
  const agendaRepository = { searchPublic: vi.fn() }
  const galleryRepository = { searchPublicAlbums: vi.fn() }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: PortalCacheService, useValue: cacheMock },
        SearchPublicPortalUseCase,
        { provide: IPostRepository, useValue: postRepository },
        { provide: IPageRepository, useValue: pageRepository },
        { provide: IAgendaRepository, useValue: agendaRepository },
        { provide: IGalleryRepository, useValue: galleryRepository },
      ],
    }).compile()

    useCase = module.get(SearchPublicPortalUseCase)
    vi.clearAllMocks()
    postRepository.searchPublic.mockResolvedValue([])
    pageRepository.searchPublic.mockResolvedValue([])
    agendaRepository.searchPublic.mockResolvedValue([])
    galleryRepository.searchPublicAlbums.mockResolvedValue([])
  })

  it.each([undefined, '', '   ', 'a', ' a '])(
    'returns empty arrays without querying repositories for blank or <2 char query %j',
    async (query) => {
      const result = await useCase.execute(query, NOW)

      expect(result).toEqual({
        posts: [],
        pages: [],
        agendas: [],
        albums: [],
      })
      expect(postRepository.searchPublic).not.toHaveBeenCalled()
      expect(pageRepository.searchPublic).not.toHaveBeenCalled()
      expect(agendaRepository.searchPublic).not.toHaveBeenCalled()
      expect(galleryRepository.searchPublicAlbums).not.toHaveBeenCalled()
    },
  )

  it('queries all four public repositories with trimmed query and max 5 per group', async () => {
    postRepository.searchPublic.mockResolvedValue([
      {
        id: 'post-1',
        type: PostType.BERITA,
        title: 'Program Tahfidz Santri',
        slug: 'program-tahfidz-santri',
        summary: 'Kegiatan hafalan Quran.',
        body: '<p>Detail</p>',
        coverFileId: null,
        coverAltText: null,
        categoryId: null,
        status: ContentStatus.PUBLISHED,
        publishedAt: NOW,
        scheduledAt: null,
        expiresAt: null,
        attachmentFileId: null,
        pinnedAt: null,
        metaTitle: null,
        metaDescription: null,
        authorId: AUTHOR_ID,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
        author: {
          id: AUTHOR_ID,
          identifier: 'humas',
          profile: { name: 'Humas' },
        },
        category: null,
        coverFile: null,
        attachment: null,
        tags: [],
      },
    ])
    pageRepository.searchPublic.mockResolvedValue([
      {
        id: 'page-1',
        title: 'Kurikulum Tahfidz',
        slug: 'kurikulum-tahfidz',
        body: '<p>Penjelasan program tahfidz.</p>',
        metaTitle: null,
        metaDescription: null,
        status: ContentStatus.PUBLISHED,
        publishedAt: NOW,
        authorId: AUTHOR_ID,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      },
    ])
    agendaRepository.searchPublic.mockResolvedValue([
      {
        id: 'agenda-1',
        title: 'Wisuda Tahfidz',
        slug: 'wisuda-tahfidz',
        description: '<p>Aula madrasah</p>',
        startTime: NOW,
        endTime: NOW,
        location: 'Aula',
        coverFileId: null,
        status: ContentStatus.PUBLISHED,
        publishedAt: NOW,
        scheduledAt: null,
        authorId: AUTHOR_ID,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      },
    ])
    galleryRepository.searchPublicAlbums.mockResolvedValue([
      {
        id: 'album-1',
        title: 'Dokumentasi Tahfidz',
        slug: 'dokumentasi-tahfidz',
        description: 'Foto wisuda',
        eventDate: NOW,
        coverFileId: null,
        status: ContentStatus.PUBLISHED,
        publishedAt: NOW,
        scheduledAt: null,
        authorId: AUTHOR_ID,
        version: 1,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
        photoCount: 8,
      },
    ])

    const result = await useCase.execute('  tahfidz  ', NOW)

    expect(postRepository.searchPublic).toHaveBeenCalledWith('tahfidz', 5, NOW)
    expect(pageRepository.searchPublic).toHaveBeenCalledWith('tahfidz', 5, NOW)
    expect(agendaRepository.searchPublic).toHaveBeenCalledWith(
      'tahfidz',
      5,
      NOW,
    )
    expect(galleryRepository.searchPublicAlbums).toHaveBeenCalledWith(
      'tahfidz',
      5,
      NOW,
    )
    expect(result.posts).toHaveLength(1)
    expect(result.posts[0].slug).toBe('program-tahfidz-santri')
    expect(result.pages).toEqual([
      {
        id: 'page-1',
        title: 'Kurikulum Tahfidz',
        slug: 'kurikulum-tahfidz',
        summary: 'Penjelasan program tahfidz.',
        publishedAt: NOW,
        updatedAt: NOW,
      },
    ])
    expect(result.agendas).toHaveLength(1)
    expect(result.agendas[0].slug).toBe('wisuda-tahfidz')
    expect(result.albums).toHaveLength(1)
    expect(result.albums[0].photoCount).toBe(8)
  })
})

describe('Public search repositories visibility filters', () => {
  it('applies public visibility predicates across posts, pages, agendas, and albums without excluding unlinked pages', async () => {
    const prisma = {
      post: { findMany: vi.fn().mockResolvedValue([]) },
      portalPage: { findMany: vi.fn().mockResolvedValue([]) },
      agendaEntry: { findMany: vi.fn().mockResolvedValue([]) },
      galleryAlbum: { findMany: vi.fn().mockResolvedValue([]) },
    }
    const profileLookup = { findByUserIds: vi.fn().mockResolvedValue([]) }

    const postRepo = new PrismaPostRepository(prisma as never, profileLookup)
    const pageRepo = new PrismaPageRepository(prisma as never)
    const agendaRepo = new PrismaAgendaRepository(prisma as never)
    const galleryRepo = new PrismaGalleryRepository(prisma as never)

    await Promise.all([
      postRepo.searchPublic('tahfidz', 5, NOW),
      pageRepo.searchPublic('tahfidz', 5, NOW),
      agendaRepo.searchPublic('tahfidz', 5, NOW),
      galleryRepo.searchPublicAlbums('tahfidz', 5, NOW),
    ])

    const expectedVisibility = {
      deletedAt: null,
      status: { in: [ContentStatus.SCHEDULED, ContentStatus.PUBLISHED] },
      publishedAt: { not: null, lte: NOW },
    }

    expect(prisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedVisibility),
        take: 5,
      }),
    )
    expect(prisma.portalPage.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedVisibility),
        take: 5,
      }),
    )
    const pageWhere = (
      prisma.portalPage.findMany.mock.calls[0][0] as {
        where: Record<string, unknown>
      }
    ).where
    expect(pageWhere).not.toHaveProperty('navItems')
    expect(prisma.agendaEntry.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedVisibility),
        take: 5,
      }),
    )
    expect(prisma.galleryAlbum.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining(expectedVisibility),
        take: 5,
      }),
    )
  })
})
