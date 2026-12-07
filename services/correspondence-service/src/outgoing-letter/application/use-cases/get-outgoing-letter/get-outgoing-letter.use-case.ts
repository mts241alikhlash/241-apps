import { Injectable, NotFoundException } from '@nestjs/common'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'

@Injectable()
export class GetOutgoingLetterUseCase {
  constructor(private readonly letters: IOutgoingLetterRepository) {}

  async execute(id: string): Promise<OutgoingLetterRecord> {
    const existing = await this.letters.findById(id)
    if (!existing) {
      throw new NotFoundException('Surat keluar tidak ditemukan')
    }
    return existing
  }
}
