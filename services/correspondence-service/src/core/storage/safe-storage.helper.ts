import type { Logger } from '@nestjs/common'
import type { StorageService } from './storage.service.js'

export interface UploadedImagePayload {
  buffer: Buffer
  size: number
  originalName: string
}

export async function safeDeleteStorageFile(
  logger: Logger,
  storage: StorageService,
  key: string,
): Promise<void> {
  try {
    await storage.deleteFile(key)
  } catch (error: unknown) {
    logger.warn(
      `Failed to delete storage object ${key}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    )
  }
}

export async function pruneReplacedAssetIfUnreferenced(params: {
  logger: Logger
  storage: StorageService
  oldKey: string | null
  newKey: string
  isReferenced: (key: string) => Promise<boolean>
}): Promise<void> {
  if (!params.oldKey || params.oldKey === params.newKey) {
    return
  }
  try {
    const referenced = await params.isReferenced(params.oldKey)
    if (!referenced) {
      await safeDeleteStorageFile(params.logger, params.storage, params.oldKey)
    }
  } catch (error: unknown) {
    params.logger.warn(
      `Failed to verify snapshot retention for ${params.oldKey}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    )
  }
}
