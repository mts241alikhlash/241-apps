import { Injectable, NotFoundException } from '@nestjs/common'
import type { Readable } from 'node:stream'
import { StorageService } from '../../../core/storage/storage.service.js'
import {
  IMAGE_UPLOAD_MIME_TYPES,
  sharePreviewKey,
} from '../../../platform/file/constants/file-upload.constants.js'
import { IFileRepository } from '../../../platform/file/domain/interfaces/file-repository.interface.js'
import { PREVIEW_VARIANT } from '../../homepage/constants/meta.constants.js'
import { extractEditorialFileIds } from '../domain/policies/school-profile-editorial.schema.js'
import { ISchoolProfileRepository } from '../domain/repositories/school-profile-repository.interface.js'

const SAFE_IMAGE_MIME_TYPES = new Set<string>(IMAGE_UPLOAD_MIME_TYPES)

function sanitizeImageMimeType(raw: string | null | undefined): string {
  const normalized = raw?.split(';')[0]?.trim().toLowerCase() ?? ''
  return SAFE_IMAGE_MIME_TYPES.has(normalized)
    ? normalized
    : 'application/octet-stream'
}

export interface AdminProfileMediaResult {
  stream: Readable
  mimeType: string
  contentLength: number | null
}

@Injectable()
export class GetAdminProfileMediaUseCase {
  constructor(
    private readonly schoolProfileRepository: ISchoolProfileRepository,
    private readonly fileRepository: IFileRepository,
    private readonly storage: StorageService,
  ) {}

  async execute(
    fileId: string,
    variant?: string,
  ): Promise<AdminProfileMediaResult> {
    const entity = await this.schoolProfileRepository.findDefault()
    const allowedIds = new Set([
      ...extractEditorialFileIds(entity?.draft),
      ...extractEditorialFileIds(entity?.published),
    ])

    if (!allowedIds.has(fileId.toLowerCase())) {
      throw new NotFoundException('Document not found')
    }

    const file = await this.fileRepository.findById(fileId)
    if (!file) {
      throw new NotFoundException('Document not found')
    }

    const isPreview = variant === PREVIEW_VARIANT
    const key = isPreview ? sharePreviewKey(file.storageKey) : file.storageKey
    const object = await this.storage.getObject(key)
    const mimeType = isPreview
      ? sanitizeImageMimeType(object.contentType ?? 'image/jpeg')
      : sanitizeImageMimeType(file.mimeType)

    return {
      stream: object.stream,
      mimeType,
      contentLength: object.contentLength,
    }
  }
}
