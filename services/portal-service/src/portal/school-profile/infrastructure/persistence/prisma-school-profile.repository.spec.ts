import { Prisma } from '../../../../generated/prisma/client.js'
import { DEFAULT_SCHOOL_PROFILE_EDITORIAL } from '../../domain/policies/school-profile-editorial.schema.js'
import { PrismaSchoolProfileRepository } from './prisma-school-profile.repository.js'

const PROFILE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const USER_ID = '11111111-1111-4111-8111-111111111111'
const SLIDE_FILE_ID = '22222222-2222-4222-8222-222222222222'
const PRINCIPAL_FILE_ID = '33333333-3333-4333-8333-333333333333'

function makeRow(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-12-04T08:00:00Z')
  return {
    id: PROFILE_ID,
    key: 'default',
    published: null,
    draft: null,
    publishedAt: null,
    publishedById: null,
    draftUpdatedAt: null,
    draftUpdatedById: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function makePrisma() {
  const tx = {
    portalSchoolProfile: {
      findUnique: vi.fn().mockResolvedValue(null),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUniqueOrThrow: vi.fn(),
    },
  }
  return {
    tx,
    portalSchoolProfile: {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    $transaction: vi.fn((fn: (txClient: unknown) => unknown) => fn(tx)),
  }
}

describe('PrismaSchoolProfileRepository', () => {
  it('finds the default singleton profile record or returns null', async () => {
    const prisma = makePrisma()
    const repo = new PrismaSchoolProfileRepository(prisma as never)

    await expect(repo.findDefault()).resolves.toBeNull()
    expect(prisma.portalSchoolProfile.findUnique).toHaveBeenCalledWith({
      where: { key: 'default' },
    })

    const row = makeRow({ published: DEFAULT_SCHOOL_PROFILE_EDITORIAL })
    prisma.portalSchoolProfile.findUnique.mockResolvedValue(row)
    const entity = await repo.findDefault()
    expect(entity?.published).toEqual(DEFAULT_SCHOOL_PROFILE_EDITORIAL)
    expect(entity?.draft).toBeNull()
  })

  it('upserts draft without touching published fields', async () => {
    const prisma = makePrisma()
    const draft = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: 'Visi draf',
      },
    }
    prisma.portalSchoolProfile.upsert.mockResolvedValue(makeRow({ draft }))

    const repo = new PrismaSchoolProfileRepository(prisma as never)
    const saved = await repo.saveDraft(draft, USER_ID)

    const call = prisma.portalSchoolProfile.upsert.mock.calls[0][0] as {
      where: { key: string }
      create: Record<string, unknown>
      update: Record<string, unknown>
    }
    expect(call.where).toEqual({ key: 'default' })
    expect(call.update).toEqual({
      draft,
      draftUpdatedAt: expect.any(Date),
      draftUpdatedById: USER_ID,
    })
    expect(call.update).not.toHaveProperty('published')
    expect(saved.draft?.about.vision).toBe('Visi draf')
  })

  it('publishes draft atomically and clears draft columns', async () => {
    const prisma = makePrisma()
    const draftTime = new Date('2026-12-04T07:00:00Z')
    const draft = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: 'Visi terbit',
      },
    }
    prisma.tx.portalSchoolProfile.findUnique.mockResolvedValue(
      makeRow({ draft, draftUpdatedAt: draftTime, draftUpdatedById: USER_ID }),
    )
    prisma.tx.portalSchoolProfile.updateMany.mockResolvedValue({ count: 1 })
    prisma.tx.portalSchoolProfile.findUniqueOrThrow.mockResolvedValue(
      makeRow({
        published: draft,
        publishedAt: new Date('2026-12-04T08:00:00Z'),
        publishedById: USER_ID,
      }),
    )

    const repo = new PrismaSchoolProfileRepository(prisma as never)
    const published = await repo.publish(USER_ID)

    expect(prisma.tx.portalSchoolProfile.updateMany).toHaveBeenCalledWith({
      where: {
        id: PROFILE_ID,
        draftUpdatedAt: draftTime,
        NOT: { draft: { equals: Prisma.DbNull } },
      },
      data: {
        published: draft,
        draft: Prisma.DbNull,
        publishedAt: expect.any(Date),
        publishedById: USER_ID,
        draftUpdatedAt: null,
        draftUpdatedById: null,
      },
    })
    expect(published?.published?.about.vision).toBe('Visi terbit')
    expect(published?.draft).toBeNull()
  })

  it('returns null on publish when no draft exists or concurrent save occurred', async () => {
    const prisma = makePrisma()
    const repo = new PrismaSchoolProfileRepository(prisma as never)

    await expect(repo.publish(USER_ID)).resolves.toBeNull()

    prisma.tx.portalSchoolProfile.findUnique.mockResolvedValue(
      makeRow({ draft: DEFAULT_SCHOOL_PROFILE_EDITORIAL }),
    )
    prisma.tx.portalSchoolProfile.updateMany.mockResolvedValue({ count: 0 })
    await expect(repo.publish(USER_ID)).resolves.toBeNull()
  })

  it('clears draft on discardDraft and returns updated entity', async () => {
    const prisma = makePrisma()
    const publishedRow = makeRow({
      published: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      draft: null,
    })
    prisma.portalSchoolProfile.findUnique.mockResolvedValue(publishedRow)

    const repo = new PrismaSchoolProfileRepository(prisma as never)
    const res = await repo.discardDraft()

    expect(prisma.portalSchoolProfile.updateMany).toHaveBeenCalledWith({
      where: { key: 'default' },
      data: {
        draft: Prisma.DbNull,
        draftUpdatedAt: null,
        draftUpdatedById: null,
      },
    })
    expect(res?.published).toEqual(DEFAULT_SCHOOL_PROFILE_EDITORIAL)
  })

  it('lists unique file IDs referenced in draft', async () => {
    const prisma = makePrisma()
    const repo = new PrismaSchoolProfileRepository(prisma as never)

    await expect(repo.listDraftFileIds()).resolves.toEqual([])

    prisma.portalSchoolProfile.findUnique.mockResolvedValue({
      draft: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        hero: {
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
          slides: [
            {
              fileId: SLIDE_FILE_ID,
              builtInSrc: null,
              title: 'Foto 1',
              caption: 'Ket',
              alt: 'Alt',
            },
          ],
        },
        about: {
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
          principalPhotoFileId: PRINCIPAL_FILE_ID,
        },
      },
    })

    await expect(repo.listDraftFileIds()).resolves.toEqual([
      SLIDE_FILE_ID,
      PRINCIPAL_FILE_ID,
    ])
  })

  it('rejects publish when expectedDraftUpdatedAt does not match current draftUpdatedAt', async () => {
    const prisma = makePrisma()
    prisma.tx.portalSchoolProfile.findUnique.mockResolvedValue(
      makeRow({
        draft: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        draftUpdatedAt: new Date('2026-12-04T08:05:00Z'),
      }),
    )

    const repo = new PrismaSchoolProfileRepository(prisma as never)
    const result = await repo.publish(USER_ID, new Date('2026-12-04T08:00:00Z'))

    expect(result).toBeNull()
    expect(prisma.tx.portalSchoolProfile.updateMany).not.toHaveBeenCalled()
  })

  it('restores previous published and draft state guarded by expectedPublishedAt', async () => {
    const prisma = makePrisma()
    const previousPublishedAt = new Date('2026-12-01T08:00:00Z')
    const previousDraftUpdatedAt = new Date('2026-12-04T07:00:00Z')
    const failedPublishedAt = new Date('2026-12-04T08:00:00Z')
    const previous = makeRow({
      published: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      draft: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      publishedAt: previousPublishedAt,
      publishedById: USER_ID,
      draftUpdatedAt: previousDraftUpdatedAt,
      draftUpdatedById: USER_ID,
    })

    const repo = new PrismaSchoolProfileRepository(prisma as never)
    await repo.restoreState(previous, failedPublishedAt)

    expect(prisma.portalSchoolProfile.updateMany).toHaveBeenCalledWith({
      where: { id: PROFILE_ID, publishedAt: failedPublishedAt },
      data: {
        published: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        draft: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        publishedAt: previousPublishedAt,
        publishedById: USER_ID,
        draftUpdatedAt: previousDraftUpdatedAt,
        draftUpdatedById: USER_ID,
      },
    })
  })
})
