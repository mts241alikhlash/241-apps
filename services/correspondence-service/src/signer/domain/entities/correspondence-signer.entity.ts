import { BadRequestException } from '@nestjs/common'

export interface CorrespondenceSignerRecord {
  id: string
  employeeId: string | null
  userId: string | null
  name: string
  title: string
  nip: string | null
  signatureStorageKey: string | null
  isDefault: boolean
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
}

export function assertDefaultRequiresActive(
  isDefault: boolean,
  isActive: boolean,
): void {
  if (isDefault && !isActive) {
    throw new BadRequestException(
      'Penandatangan nonaktif tidak dapat dijadikan default',
    )
  }
}
