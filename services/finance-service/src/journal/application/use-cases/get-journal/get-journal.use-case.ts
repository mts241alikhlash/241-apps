import { Injectable, NotFoundException } from '@nestjs/common'
import type { JournalEntryRecord } from '../../../domain/entities/journal-entry.entity.js'
import { IJournalRepository } from '../../../domain/repositories/journal.repository.js'

@Injectable()
export class GetJournalUseCase {
  constructor(private readonly journals: IJournalRepository) {}

  async execute(id: string): Promise<JournalEntryRecord> {
    const entry = await this.journals.findById(id)
    if (!entry) {
      throw new NotFoundException('Journal entry not found')
    }
    return entry
  }
}
