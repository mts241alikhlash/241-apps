import { Injectable, NotFoundException } from '@nestjs/common'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'

@Injectable()
export class GetIncomingLetterUseCase {
  constructor(private readonly incomingLetters: IIncomingLetterRepository) {}

  async execute(id: string): Promise<IncomingLetterRecord> {
    const existing = await this.incomingLetters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat masuk tidak ditemukan')
    }
    return existing
  }
}
