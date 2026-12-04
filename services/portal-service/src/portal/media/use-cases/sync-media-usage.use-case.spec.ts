import { Test, TestingModule } from '@nestjs/testing'
import { MediaUsageKind } from '../domain/enums/media-usage-kind.enum.js'
import { IMediaUsageRepository } from '../domain/interfaces/media-usage-repository.interface.js'
import { SyncMediaUsageUseCase } from './sync-media-usage.use-case.js'
import { PortalCacheService } from '../../shared/services/portal-cache.service.js'

const COVER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const IN_BODY = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const SECOND_IN_BODY = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const ATTACHMENT = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'

const cacheMock = { invalidate: vi.fn(), get: vi.fn(), set: vi.fn() }

describe('SyncMediaUsageUseCase', () => {
  let useCase: SyncMediaUsageUseCase
  const repository = { replaceForOwner: vi.fn() }

  function written(): { fileId: string; kind: string }[] {
    const [, , usages] = repository.replaceForOwner.mock.calls[0] as [
      string,
      string,
      { fileId: string; kind: string }[],
    ]
    return usages
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        { provide: PortalCacheService, useValue: cacheMock },
        SyncMediaUsageUseCase,
        { provide: IMediaUsageRepository, useValue: repository },
      ],
    }).compile()

    useCase = module.get(SyncMediaUsageUseCase)
    vi.clearAllMocks()
    repository.replaceForOwner.mockResolvedValue(undefined)
  })

  it('records the explicit cover and attachment', async () => {
    await useCase.execute({
      column: 'postId',
      ownerId: 'post-1',
      coverFileId: COVER,
      attachmentFileId: ATTACHMENT,
    })

    expect(written()).toEqual(
      expect.arrayContaining([
        { fileId: COVER, kind: MediaUsageKind.COVER, postId: 'post-1' },
        {
          fileId: ATTACHMENT,
          kind: MediaUsageKind.ATTACHMENT,
          postId: 'post-1',
        },
      ]),
    )
  })

  it('finds every image the body renders', async () => {
    await useCase.execute({
      column: 'postId',
      ownerId: 'post-1',
      body: `<p><img src="/portal/public/media/${IN_BODY}"></p><p><img src="/portal/public/media/${SECOND_IN_BODY}"></p>`,
    })

    expect(written().map((usage) => usage.fileId)).toEqual([
      IN_BODY,
      SECOND_IN_BODY,
    ])
  })

  it('finds a file referenced from a download link, not only an img', async () => {
    await useCase.execute({
      column: 'postId',
      ownerId: 'post-1',
      body: `<a href="/portal/public/media/${IN_BODY}">Unduh</a>`,
    })

    expect(written()).toHaveLength(1)
  })

  it('ignores an external image the editor pasted in', async () => {
    await useCase.execute({
      column: 'postId',
      ownerId: 'post-1',
      body: '<img src="https://example.com/foto.jpg">',
    })

    expect(written()).toEqual([])
  })

  it('writes one row per file when the same image appears twice in the body', async () => {
    await useCase.execute({
      column: 'postId',
      ownerId: 'post-1',
      body: `<img src="/portal/public/media/${IN_BODY}"><img src="/portal/public/media/${IN_BODY}">`,
    })

    expect(written()).toHaveLength(1)
  })

  it('keeps cover and body as separate roles for the same file', async () => {
    await useCase.execute({
      column: 'postId',
      ownerId: 'post-1',
      coverFileId: COVER,
      body: `<img src="/portal/public/media/${COVER}">`,
    })

    expect(written()).toEqual([
      { fileId: COVER, kind: MediaUsageKind.COVER, postId: 'post-1' },
      { fileId: COVER, kind: MediaUsageKind.BODY, postId: 'post-1' },
    ])
  })

  it('replaces the whole set rather than adding to it', async () => {
    await useCase.execute({ column: 'postId', ownerId: 'post-1', body: '' })

    expect(repository.replaceForOwner).toHaveBeenCalledWith(
      'postId',
      'post-1',
      [],
    )
  })

  it('records album photos under their own kind', async () => {
    await useCase.execute({
      column: 'albumId',
      ownerId: 'album-1',
      albumPhotoFileIds: [COVER, IN_BODY],
    })

    expect(written()).toEqual([
      { fileId: COVER, kind: MediaUsageKind.ALBUM_PHOTO, albumId: 'album-1' },
      { fileId: IN_BODY, kind: MediaUsageKind.ALBUM_PHOTO, albumId: 'album-1' },
    ])
  })

  it('records school profile images under the PROFILE kind', async () => {
    await useCase.execute({
      column: 'profileId',
      ownerId: 'profile-1',
      profileFileIds: [COVER, IN_BODY, COVER],
    })

    expect(written()).toEqual([
      { fileId: COVER, kind: MediaUsageKind.PROFILE, profileId: 'profile-1' },
      {
        fileId: IN_BODY,
        kind: MediaUsageKind.PROFILE,
        profileId: 'profile-1',
      },
    ])
  })
})
