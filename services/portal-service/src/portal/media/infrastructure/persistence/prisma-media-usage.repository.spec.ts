import { ContentStatus, Prisma } from '../../../../generated/prisma/client.js'
import { PrismaMediaUsageRepository } from './prisma-media-usage.repository.js'

const FILE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const PROFILE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const POST_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

function makePrisma() {
  return {
    portalMediaUsage: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
    },
    $transaction: vi.fn((ops: unknown[]) => Promise.all(ops)),
  }
}

describe('PrismaMediaUsageRepository', () => {
  it('writes profileId when replacing usages for the school profile owner', async () => {
    const prisma = makePrisma()
    const repo = new PrismaMediaUsageRepository(prisma as never)

    await repo.replaceForOwner('profileId', PROFILE_ID, [
      { fileId: FILE_ID, kind: 'PROFILE', profileId: PROFILE_ID },
    ])

    expect(prisma.portalMediaUsage.deleteMany).toHaveBeenCalledWith({
      where: { profileId: PROFILE_ID },
    })
    expect(prisma.portalMediaUsage.createMany).toHaveBeenCalledWith({
      data: [
        {
          fileId: FILE_ID,
          kind: 'PROFILE',
          postId: null,
          agendaId: null,
          albumId: null,
          pageId: null,
          profileId: PROFILE_ID,
        },
      ],
    })
  })

  it('authorizes files referenced by a visible post or a published school profile', async () => {
    const prisma = makePrisma()
    const now = new Date('2026-12-04T08:00:00Z')
    prisma.portalMediaUsage.findFirst.mockResolvedValue({ id: 'usage-1' })

    const repo = new PrismaMediaUsageRepository(prisma as never)
    const allowed = await repo.isPubliclyReferenced(FILE_ID, now)

    expect(allowed).toBe(true)
    expect(prisma.portalMediaUsage.findFirst).toHaveBeenCalledWith({
      where: {
        fileId: FILE_ID,
        OR: [
          {
            post: {
              deletedAt: null,
              status: {
                in: [ContentStatus.SCHEDULED, ContentStatus.PUBLISHED],
              },
              publishedAt: { not: null, lte: now },
            },
          },
          {
            profile: {
              published: { not: Prisma.AnyNull },
            },
          },
        ],
      },
      select: { id: true },
    })
  })

  it('returns false when no visible post or published profile matches', async () => {
    const prisma = makePrisma()
    const repo = new PrismaMediaUsageRepository(prisma as never)

    await expect(repo.isPubliclyReferenced(FILE_ID)).resolves.toBe(false)
  })

  it('maps both post and profile owners in findOwners', async () => {
    const prisma = makePrisma()
    const now = new Date('2026-12-04T08:00:00Z')
    prisma.portalMediaUsage.findMany.mockResolvedValue([
      {
        kind: 'COVER',
        postId: POST_ID,
        post: {
          id: POST_ID,
          title: 'Berita Terbit',
          status: ContentStatus.PUBLISHED,
          publishedAt: new Date('2026-12-01T00:00:00Z'),
          deletedAt: null,
        },
        profileId: null,
        profile: null,
      },
      {
        kind: 'PROFILE',
        postId: null,
        post: null,
        profileId: PROFILE_ID,
        profile: {
          id: PROFILE_ID,
          published: { hero: {} },
        },
      },
      {
        kind: 'PROFILE',
        postId: null,
        post: null,
        profileId: PROFILE_ID,
        profile: {
          id: PROFILE_ID,
          published: null,
        },
      },
    ])

    const repo = new PrismaMediaUsageRepository(prisma as never)
    await expect(repo.findOwners(FILE_ID, now)).resolves.toEqual([
      {
        kind: 'COVER',
        ownerType: 'post',
        ownerId: POST_ID,
        title: 'Berita Terbit',
        isPublic: true,
      },
      {
        kind: 'PROFILE',
        ownerType: 'profile',
        ownerId: PROFILE_ID,
        title: 'Profil Madrasah',
        isPublic: true,
      },
      {
        kind: 'PROFILE',
        ownerType: 'profile',
        ownerId: PROFILE_ID,
        title: 'Profil Madrasah',
        isPublic: false,
      },
    ])
  })
})
