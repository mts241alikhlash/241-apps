import { Test, TestingModule } from '@nestjs/testing'
import { ISchoolProfileRepository } from '../../school-profile/domain/repositories/school-profile-repository.interface.js'
import { IMediaUsageRepository } from '../domain/interfaces/media-usage-repository.interface.js'
import { PortalFileUsageChecker } from './portal-file-usage.checker.js'

const FILE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const OTHER_FILE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

describe('PortalFileUsageChecker', () => {
  let checker: PortalFileUsageChecker
  const mediaUsageRepository = {
    findOwners: vi.fn(),
  }
  const schoolProfileRepository = {
    listDraftFileIds: vi.fn(),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortalFileUsageChecker,
        { provide: IMediaUsageRepository, useValue: mediaUsageRepository },
        {
          provide: ISchoolProfileRepository,
          useValue: schoolProfileRepository,
        },
      ],
    }).compile()

    checker = module.get(PortalFileUsageChecker)
    vi.clearAllMocks()
    mediaUsageRepository.findOwners.mockResolvedValue([])
    schoolProfileRepository.listDraftFileIds.mockResolvedValue([])
  })

  it('blocks deletion when a fileId is referenced only in PortalSchoolProfile.draft', async () => {
    schoolProfileRepository.listDraftFileIds.mockResolvedValue([FILE_ID])

    await expect(checker.findReferences(FILE_ID)).resolves.toEqual([
      { label: 'Draf Profil Madrasah', isPublic: false },
    ])
  })

  it('returns media usage references from posts and published profile alongside draft references', async () => {
    mediaUsageRepository.findOwners.mockResolvedValue([
      {
        kind: 'COVER',
        ownerType: 'post',
        ownerId: 'post-1',
        title: 'Kegiatan Mabit',
        isPublic: true,
      },
      {
        kind: 'PROFILE',
        ownerType: 'profile',
        ownerId: 'profile-1',
        title: 'Profil Madrasah',
        isPublic: true,
      },
    ])
    schoolProfileRepository.listDraftFileIds.mockResolvedValue([FILE_ID])

    await expect(checker.findReferences(FILE_ID)).resolves.toEqual([
      { label: 'Konten "Kegiatan Mabit"', isPublic: true },
      { label: 'Profil Madrasah', isPublic: true },
      { label: 'Draf Profil Madrasah', isPublic: false },
    ])
  })

  it('returns an empty array when neither media usage nor profile draft references the file', async () => {
    schoolProfileRepository.listDraftFileIds.mockResolvedValue([OTHER_FILE_ID])

    await expect(checker.findReferences(FILE_ID)).resolves.toEqual([])
  })
})
