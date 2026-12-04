import { BadRequestException } from '@nestjs/common'
import {
  ACCEPTED_IMAGE_FORMATS_LABEL,
  IMAGE_UPLOAD_MIME_TYPES,
} from '../../../../platform/file/constants/file-upload.constants.js'
import type { IFileRepository } from '../../../../platform/file/domain/interfaces/file-repository.interface.js'

const ALLOWED_IMAGE_MIME_TYPES: readonly string[] = IMAGE_UPLOAD_MIME_TYPES

export async function validateProfileImageFiles(
  fileRepository: IFileRepository,
  fileIds: string[],
): Promise<void> {
  if (fileIds.length === 0) {
    return
  }

  const files = await Promise.all(
    fileIds.map((fileId) => fileRepository.findById(fileId)),
  )

  for (let i = 0; i < fileIds.length; i++) {
    const fileId = fileIds[i]
    const file = files[i]
    if (file?.deletedAt !== null) {
      throw new BadRequestException(`Image file ${fileId} was not found`)
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimeType)) {
      throw new BadRequestException(
        `File ${fileId} must be an image (${ACCEPTED_IMAGE_FORMATS_LABEL})`,
      )
    }
  }
}
