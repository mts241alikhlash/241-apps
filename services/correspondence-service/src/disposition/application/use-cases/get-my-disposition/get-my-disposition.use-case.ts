import { Injectable } from '@nestjs/common'
import type { LetterDispositionWithLetterRecord } from '../../../domain/entities/letter-disposition.entity.js'
import { assertOwnDisposition } from '../../../domain/policies/disposition-status.policy.js'
import { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'

@Injectable()
export class GetMyDispositionUseCase {
  constructor(private readonly dispositions: ILetterDispositionRepository) {}

  async execute(
    id: string,
    callerUserId: string,
  ): Promise<LetterDispositionWithLetterRecord> {
    const existing = await this.dispositions.findById(id)
    assertOwnDisposition(existing, callerUserId)
    return existing
  }
}
