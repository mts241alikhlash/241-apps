import type { CorrespondenceSignerRecord } from '../entities/correspondence-signer.entity.js'

export interface CreateCorrespondenceSignerRepoInput {
  employeeId: string | null
  userId: string | null
  name: string
  title: string
  nip: string | null
  isDefault: boolean
  isActive: boolean
}

export interface UpdateCorrespondenceSignerRepoInput {
  employeeId?: string | null
  userId?: string | null
  name?: string
  title?: string
  nip?: string | null
  isDefault?: boolean
  isActive?: boolean
}

export abstract class ICorrespondenceSignerRepository {
  abstract findAll(
    includeInactive?: boolean,
  ): Promise<CorrespondenceSignerRecord[]>
  abstract findById(id: string): Promise<CorrespondenceSignerRecord | null>
  abstract create(
    input: CreateCorrespondenceSignerRepoInput,
  ): Promise<CorrespondenceSignerRecord>
  abstract update(
    id: string,
    input: UpdateCorrespondenceSignerRepoInput,
  ): Promise<CorrespondenceSignerRecord>
  abstract softDelete(id: string): Promise<void>
  abstract setSignatureKey(
    id: string,
    key: string,
  ): Promise<CorrespondenceSignerRecord>
  abstract isStorageKeyReferencedBySnapshot(
    storageKey: string,
  ): Promise<boolean>
}
