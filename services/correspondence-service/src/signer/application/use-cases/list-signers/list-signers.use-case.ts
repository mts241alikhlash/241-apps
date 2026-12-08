import { Injectable } from '@nestjs/common'
import type { CorrespondenceSignerRecord } from '../../../domain/entities/correspondence-signer.entity.js'
import { ICorrespondenceSignerRepository } from '../../../domain/repositories/correspondence-signer.repository.js'

export interface ListSignersInput {
  includeInactive?: boolean
}

@Injectable()
export class ListSignersUseCase {
  constructor(private readonly signers: ICorrespondenceSignerRepository) {}

  execute(input?: ListSignersInput): Promise<CorrespondenceSignerRecord[]> {
    return this.signers.findAll(input?.includeInactive ?? false)
  }
}
