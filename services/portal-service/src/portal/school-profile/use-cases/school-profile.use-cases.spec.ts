import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { Readable } from 'node:stream'
import { StorageService } from '../../../core/storage/storage.service.js'
import { IFileRepository } from '../../../platform/file/domain/interfaces/file-repository.interface.js'
import {
  ISchoolSnapshotPort,
  type SchoolSnapshot,
} from '../../../platform/school-snapshot/school-snapshot.port.js'
import { SyncMediaUsageUseCase } from '../../media/use-cases/sync-media-usage.use-case.js'
import { PortalCacheService } from '../../shared/services/portal-cache.service.js'
import type { SchoolProfileEntity } from '../domain/entities/school-profile.entity.js'
import { DEFAULT_SCHOOL_PROFILE_EDITORIAL } from '../domain/policies/school-profile-editorial.schema.js'
import { ISchoolProfileRepository } from '../domain/repositories/school-profile-repository.interface.js'
import { DiscardSchoolProfileDraftUseCase } from './discard-school-profile-draft.use-case.js'
import { GetAdminProfileMediaUseCase } from './get-admin-profile-media.use-case.js'
import { GetAdminSchoolProfileUseCase } from './get-admin-school-profile.use-case.js'
import { GetPublicSchoolProfileUseCase } from './get-public-school-profile.use-case.js'
import { PublishSchoolProfileUseCase } from './publish-school-profile.use-case.js'
import { SaveSchoolProfileDraftUseCase } from './save-school-profile-draft.use-case.js'

const USER_ID = '11111111-1111-4111-8111-111111111111'
const PROFILE_ID = '22222222-2222-4222-8222-222222222222'
const DRAFT_FILE_ID = '33333333-3333-4333-8333-333333333333'
const PUBLISHED_FILE_ID = '44444444-4444-4444-8444-444444444444'
const PRINCIPAL_FILE_ID = '55555555-5555-4555-8555-555555555555'
const UNREFERENCED_FILE_ID = '66666666-6666-4666-8666-666666666666'

const SNAPSHOT: SchoolSnapshot = {
  identity: {
    name: 'MTs Persis 241 Al-Ikhlash',
    surname: 'Al-Ikhlash',
    status: 'PRIVATE',
    typeName: 'MTs',
    email: 'info@mts241alikhlash.sch.id',
    phone: '0262-123456',
    website: 'https://mts241alikhlash.sch.id',
    nsm: '121232050001',
    npsn: '20278001',
    address: 'Jl. Raya Garut',
    latitude: -7.2,
    longitude: 107.9,
    addressParts: null,
    socialMedias: [],
  },
  academic: null,
  hr: null,
  student: { activeStudentCount: 188, graduatedStudentCount: 500 },
  syncedAt: '2026-12-04T08:00:00.000Z',
}

function makeEntity(
  overrides: Partial<SchoolProfileEntity> = {},
): SchoolProfileEntity {
  const now = new Date('2026-12-04T08:00:00.000Z')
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

describe('SchoolProfile use cases', () => {
  const repository = {
    findDefault: vi.fn(),
    saveDraft: vi.fn(),
    publish: vi.fn(),
    restoreState: vi.fn(),
    discardDraft: vi.fn(),
    listDraftFileIds: vi.fn(),
  }
  const snapshotPort = {
    getSnapshot: vi.fn(),
  }
  const syncMediaUsage = {
    execute: vi.fn(),
  }
  const cache = {
    invalidate: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
  }
  const fileRepository = {
    findById: vi.fn(),
  }
  const storage = {
    getObject: vi.fn(),
  }

  let getPublic: GetPublicSchoolProfileUseCase
  let getAdmin: GetAdminSchoolProfileUseCase
  let saveDraft: SaveSchoolProfileDraftUseCase
  let publish: PublishSchoolProfileUseCase
  let discardDraft: DiscardSchoolProfileDraftUseCase
  let getAdminMedia: GetAdminProfileMediaUseCase

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetPublicSchoolProfileUseCase,
        GetAdminSchoolProfileUseCase,
        SaveSchoolProfileDraftUseCase,
        PublishSchoolProfileUseCase,
        DiscardSchoolProfileDraftUseCase,
        GetAdminProfileMediaUseCase,
        { provide: ISchoolProfileRepository, useValue: repository },
        { provide: ISchoolSnapshotPort, useValue: snapshotPort },
        { provide: SyncMediaUsageUseCase, useValue: syncMediaUsage },
        { provide: PortalCacheService, useValue: cache },
        { provide: IFileRepository, useValue: fileRepository },
        { provide: StorageService, useValue: storage },
      ],
    }).compile()

    getPublic = module.get(GetPublicSchoolProfileUseCase)
    getAdmin = module.get(GetAdminSchoolProfileUseCase)
    saveDraft = module.get(SaveSchoolProfileDraftUseCase)
    publish = module.get(PublishSchoolProfileUseCase)
    discardDraft = module.get(DiscardSchoolProfileDraftUseCase)
    getAdminMedia = module.get(GetAdminProfileMediaUseCase)

    vi.clearAllMocks()
    snapshotPort.getSnapshot.mockResolvedValue(SNAPSHOT)
    repository.findDefault.mockResolvedValue(null)
    repository.restoreState.mockResolvedValue(undefined)
    syncMediaUsage.execute.mockResolvedValue(undefined)
    cache.invalidate.mockResolvedValue(undefined)
    storage.getObject.mockResolvedValue({
      stream: Readable.from(['bytes']),
      contentType: 'image/jpeg',
      contentLength: 5,
    })
    fileRepository.findById.mockImplementation((id: string) =>
      Promise.resolve({
        id,
        categoryId: null,
        filename: `${id}.webp`,
        originalName: 'photo.webp',
        mimeType: 'image/webp',
        sizeBytes: 1024,
        storageKey: `portal/files/Umum/${id}.webp`,
        uploadedBy: USER_ID,
        createdAt: new Date('2026-12-04T08:00:00.000Z'),
        deletedAt: null,
      }),
    )
  })

  it('GetPublicSchoolProfileUseCase returns defaults without fabricated optional fields plus live snapshot', async () => {
    const result = await getPublic.execute()

    expect(result).toEqual({
      editorial: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      identity: SNAPSHOT.identity,
      academic: SNAPSHOT.academic,
      hr: SNAPSHOT.hr,
      student: SNAPSHOT.student,
      syncedAt: SNAPSHOT.syncedAt,
    })
    expect(result.editorial.about).toEqual({
      principalGreetingTitle: null,
      principalGreetingBody: null,
      principalPhotoFileId: null,
      history: null,
      vision: null,
      missions: [],
      accreditation: null,
      serviceHours: null,
    })
    expect(result.editorial.highlights).toEqual([])
  })

  it('GetPublicSchoolProfileUseCase uses published editorial and ignores draft', async () => {
    const published = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: 'Visi Terbit',
      },
    }
    const draft = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: 'Visi Draf Rahasia',
      },
    }
    repository.findDefault.mockResolvedValue(makeEntity({ published, draft }))

    const result = await getPublic.execute()

    expect(result.editorial.about.vision).toBe('Visi Terbit')
  })

  it('GetAdminSchoolProfileUseCase reports draft, published, defaults, liveSnapshot, and hasUnpublishedChanges', async () => {
    const draft = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: 'Visi Draf',
      },
    }
    const draftUpdatedAt = new Date('2026-12-04T07:30:00.000Z')
    repository.findDefault.mockResolvedValue(
      makeEntity({ draft, draftUpdatedAt }),
    )

    const result = await getAdmin.execute()

    expect(result.draft).toEqual(draft)
    expect(result.published).toBeNull()
    expect(result.defaults).toEqual(DEFAULT_SCHOOL_PROFILE_EDITORIAL)
    expect(result.liveSnapshot).toEqual(SNAPSHOT)
    expect(result.hasUnpublishedChanges).toBe(true)
    expect(result.publishedAt).toBeNull()
    expect(result.draftUpdatedAt).toEqual(draftUpdatedAt)
  })

  it('SaveSchoolProfileDraftUseCase rejects unsafe URLs and saves validated draft', async () => {
    await expect(
      saveDraft.execute(
        {
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
          hero: {
            ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
            primaryCtaUrl: 'javascript:alert(1)',
          },
        },
        USER_ID,
      ),
    ).rejects.toThrow(BadRequestException)
    expect(repository.saveDraft).not.toHaveBeenCalled()

    const validInput = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: '  Mencetak generasi Qurani.  ',
        history: '   ',
      },
    }
    repository.saveDraft.mockImplementation((draft) =>
      Promise.resolve(
        makeEntity({
          draft,
          draftUpdatedAt: new Date('2026-12-04T08:10:00.000Z'),
        }),
      ),
    )

    const saved = await saveDraft.execute(validInput, USER_ID)

    expect(repository.saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        about: expect.objectContaining({
          vision: 'Mencetak generasi Qurani.',
          history: null,
        }),
      }),
      USER_ID,
    )
    expect(saved.hasUnpublishedChanges).toBe(true)
  })

  it('PublishSchoolProfileUseCase promotes draft to published, syncs only published fileIds with column profileId, and invalidates cache', async () => {
    const publishedEditorial = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: PUBLISHED_FILE_ID,
            builtInSrc: null,
            title: 'Foto Terbit',
            caption: 'Keterangan',
            alt: 'Alt',
          },
        ],
      },
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        principalPhotoFileId: PRINCIPAL_FILE_ID,
      },
    }
    const draftUpdatedAt = new Date('2026-12-04T08:10:00.000Z')
    repository.findDefault.mockResolvedValue(
      makeEntity({
        draft: publishedEditorial,
        draftUpdatedAt,
      }),
    )
    repository.publish.mockResolvedValue(
      makeEntity({
        published: publishedEditorial,
        draft: null,
        publishedAt: new Date('2026-12-04T08:15:00.000Z'),
      }),
    )

    const result = await publish.execute(USER_ID)

    expect(repository.publish).toHaveBeenCalledWith(USER_ID, draftUpdatedAt)
    expect(syncMediaUsage.execute).toHaveBeenCalledWith({
      column: 'profileId',
      ownerId: PROFILE_ID,
      profileFileIds: [PUBLISHED_FILE_ID, PRINCIPAL_FILE_ID],
    })
    expect(cache.invalidate).toHaveBeenCalledTimes(1)
    expect(result.hasUnpublishedChanges).toBe(false)
    expect(result.published).toEqual(publishedEditorial)
  })

  it('PublishSchoolProfileUseCase throws ConflictException and skips media sync/cache invalidation when no draft exists', async () => {
    repository.findDefault.mockResolvedValue(null)
    repository.publish.mockResolvedValue(null)

    await expect(publish.execute(USER_ID)).rejects.toThrow(ConflictException)
    expect(syncMediaUsage.execute).not.toHaveBeenCalled()
    expect(cache.invalidate).not.toHaveBeenCalled()
  })

  it.each([
    ['nonexistent fileId', null],
    [
      'soft-deleted fileId',
      {
        id: PUBLISHED_FILE_ID,
        mimeType: 'image/webp',
        deletedAt: new Date('2026-12-04T07:00:00.000Z'),
      },
    ],
    [
      'non-image MIME type',
      {
        id: PUBLISHED_FILE_ID,
        mimeType: 'application/pdf',
        deletedAt: null,
      },
    ],
  ])(
    'SaveSchoolProfileDraftUseCase rejects %s with BadRequestException without saving draft',
    async (_label, resolvedFile) => {
      fileRepository.findById.mockResolvedValueOnce(resolvedFile)

      await expect(
        saveDraft.execute(
          {
            ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
            hero: {
              ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
              slides: [
                {
                  fileId: PUBLISHED_FILE_ID,
                  builtInSrc: null,
                  title: 'Foto',
                  caption: 'Ket',
                  alt: 'Alt',
                },
              ],
            },
          },
          USER_ID,
        ),
      ).rejects.toThrow(BadRequestException)
      expect(repository.saveDraft).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['nonexistent fileId', null],
    [
      'soft-deleted fileId',
      {
        id: PRINCIPAL_FILE_ID,
        mimeType: 'image/png',
        deletedAt: new Date('2026-12-04T07:00:00.000Z'),
      },
    ],
    [
      'non-image MIME type',
      {
        id: PRINCIPAL_FILE_ID,
        mimeType: 'application/pdf',
        deletedAt: null,
      },
    ],
  ])(
    'PublishSchoolProfileUseCase rejects %s with BadRequestException before publishing',
    async (_label, resolvedFile) => {
      repository.findDefault.mockResolvedValue(
        makeEntity({
          draft: {
            ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
            about: {
              ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
              principalPhotoFileId: PRINCIPAL_FILE_ID,
            },
          },
          draftUpdatedAt: new Date('2026-12-04T08:10:00.000Z'),
        }),
      )
      fileRepository.findById.mockResolvedValueOnce(resolvedFile)

      await expect(publish.execute(USER_ID)).rejects.toThrow(
        BadRequestException,
      )
      expect(repository.publish).not.toHaveBeenCalled()
      expect(syncMediaUsage.execute).not.toHaveBeenCalled()
      expect(cache.invalidate).not.toHaveBeenCalled()
    },
  )

  it('PublishSchoolProfileUseCase restores pre-publish state and skips cache invalidation when media usage sync fails', async () => {
    const previousPublished = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        vision: 'Visi Lama',
      },
    }
    const nextDraft = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: PUBLISHED_FILE_ID,
            builtInSrc: null,
            title: 'Foto Baru',
            caption: 'Keterangan',
            alt: 'Alt',
          },
        ],
      },
    }
    const previousEntity = makeEntity({
      published: previousPublished,
      draft: nextDraft,
      publishedAt: new Date('2026-12-01T08:00:00.000Z'),
      publishedById: USER_ID,
      draftUpdatedAt: new Date('2026-12-04T08:10:00.000Z'),
      draftUpdatedById: USER_ID,
    })
    const newPublishedAt = new Date('2026-12-04T08:15:00.000Z')
    repository.findDefault.mockResolvedValue(previousEntity)
    repository.publish.mockResolvedValue(
      makeEntity({
        published: nextDraft,
        draft: null,
        publishedAt: newPublishedAt,
        publishedById: USER_ID,
      }),
    )
    syncMediaUsage.execute.mockRejectedValueOnce(new Error('FK P2003'))

    await expect(publish.execute(USER_ID)).rejects.toThrow('FK P2003')
    expect(repository.restoreState).toHaveBeenCalledWith(
      previousEntity,
      newPublishedAt,
    )
    expect(cache.invalidate).not.toHaveBeenCalled()
  })

  it('DiscardSchoolProfileDraftUseCase clears draft and returns admin state', async () => {
    repository.discardDraft.mockResolvedValue(makeEntity({ draft: null }))

    const result = await discardDraft.execute()

    expect(repository.discardDraft).toHaveBeenCalledTimes(1)
    expect(result.hasUnpublishedChanges).toBe(false)
    expect(result.draft).toBeNull()
  })

  it('GetAdminProfileMediaUseCase streams object for draft-only fileId, sanitizes unsafe MIME types, and throws NotFoundException for unreferenced fileId', async () => {
    const stream = Readable.from(['img-bytes'])
    const previewStream = Readable.from(['preview-bytes'])
    repository.findDefault.mockResolvedValue(
      makeEntity({
        published: null,
        draft: {
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
          hero: {
            ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
            slides: [
              {
                fileId: DRAFT_FILE_ID,
                builtInSrc: null,
                title: 'Foto Draf',
                caption: 'Keterangan',
                alt: 'Alt',
              },
            ],
          },
        },
      }),
    )
    fileRepository.findById.mockResolvedValue({
      id: DRAFT_FILE_ID,
      mimeType: 'image/webp',
      storageKey: 'portal/files/draft-foto.webp',
    })
    storage.getObject
      .mockResolvedValueOnce({
        stream,
        contentType: 'image/webp',
        contentLength: 9,
      })
      .mockResolvedValueOnce({
        stream: previewStream,
        contentType: 'image/jpeg',
        contentLength: 13,
      })

    const original = await getAdminMedia.execute(DRAFT_FILE_ID)
    expect(original).toEqual({
      stream,
      mimeType: 'image/webp',
      contentLength: 9,
    })
    expect(storage.getObject).toHaveBeenCalledWith(
      'portal/files/draft-foto.webp',
    )

    const preview = await getAdminMedia.execute(DRAFT_FILE_ID, 'preview')
    expect(preview).toEqual({
      stream: previewStream,
      mimeType: 'image/jpeg',
      contentLength: 13,
    })
    expect(storage.getObject).toHaveBeenCalledWith(
      'portal/files/draft-foto.webp.preview.jpg',
    )

    fileRepository.findById.mockResolvedValueOnce({
      id: DRAFT_FILE_ID,
      mimeType: 'image/svg+xml',
      storageKey: 'portal/files/unsafe.svg',
    })
    storage.getObject.mockResolvedValueOnce({
      stream,
      contentType: 'image/svg+xml',
      contentLength: null,
    })
    const sanitized = await getAdminMedia.execute(DRAFT_FILE_ID)
    expect(sanitized.mimeType).toBe('application/octet-stream')
    expect(sanitized.contentLength).toBeNull()

    await expect(getAdminMedia.execute(UNREFERENCED_FILE_ID)).rejects.toThrow(
      NotFoundException,
    )
    expect(storage.getObject).toHaveBeenCalledTimes(3)
  })
})
