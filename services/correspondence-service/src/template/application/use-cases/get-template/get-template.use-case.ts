import { Injectable, NotFoundException } from '@nestjs/common'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'

@Injectable()
export class GetTemplateUseCase {
  constructor(private readonly templates: ILetterTemplateRepository) {}

  async execute(id: string): Promise<LetterTemplateRecord> {
    const template = await this.templates.findById(id)
    if (!template) {
      throw new NotFoundException('Template surat tidak ditemukan')
    }
    return template
  }
}
