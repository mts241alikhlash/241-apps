import { Injectable } from '@nestjs/common'
import {
  FileUsageReference,
  IFileUsageChecker,
} from '../../../platform/file/domain/interfaces/file-usage-checker.interface.js'
import { ISchoolProfileRepository } from '../../school-profile/domain/repositories/school-profile-repository.interface.js'
import { IMediaUsageRepository } from '../domain/interfaces/media-usage-repository.interface.js'

const OWNER_LABELS: Record<string, string> = {
  post: 'Konten',
  agenda: 'Agenda',
  album: 'Album',
  page: 'Halaman',
}

@Injectable()
export class PortalFileUsageChecker extends IFileUsageChecker {
  constructor(
    private readonly mediaUsageRepository: IMediaUsageRepository,
    private readonly schoolProfileRepository: ISchoolProfileRepository,
  ) {
    super()
  }

  async findReferences(fileId: string): Promise<FileUsageReference[]> {
    const [owners, draftFileIds] = await Promise.all([
      this.mediaUsageRepository.findOwners(fileId),
      this.schoolProfileRepository.listDraftFileIds(),
    ])

    const references: FileUsageReference[] = owners.map((owner) => ({
      label:
        owner.ownerType === 'profile'
          ? owner.title
          : `${OWNER_LABELS[owner.ownerType] ?? owner.ownerType} "${owner.title}"`,
      isPublic: owner.isPublic,
    }))

    const normalizedFileId = fileId.toLowerCase()
    if (draftFileIds.some((id) => id.toLowerCase() === normalizedFileId)) {
      references.push({
        label: 'Draf Profil Madrasah',
        isPublic: false,
      })
    }

    return references
  }
}
