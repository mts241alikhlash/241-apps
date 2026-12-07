import { NotFoundException } from '@nestjs/common'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import type { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'
import { GetTemplateUseCase } from './get-template.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const TEMPLATE_ID = '33333333-3333-4333-8333-333333333333'

const TEMPLATE: LetterTemplateRecord = {
  id: TEMPLATE_ID,
  categoryId: '22222222-2222-4222-8222-222222222222',
  name: 'Pemberitahuan Umum',
  layoutType: 'FORMAL_LETTER',
  entitySource: 'NONE',
  defaultSubject: 'Pemberitahuan',
  defaultAttachmentLabel: '-',
  showRecipientBlock: true,
  defaultRecipientHtml: null,
  showBasmalah: false,
  showHijriDate: true,
  showClosingMotto: true,
  bodyHtml: '<p>Isi</p>',
  decreeSections: null,
  hasAppendix: false,
  appendixTitle: null,
  appendixHtml: null,
  isActive: true,
  createdById: null,
  updatedById: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('GetTemplateUseCase', () => {
  it('returns template when found and throws 404 when missing', async () => {
    const repo = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(TEMPLATE)
        .mockResolvedValueOnce(null),
    } as unknown as ILetterTemplateRepository
    const useCase = new GetTemplateUseCase(repo)

    await expect(useCase.execute(TEMPLATE_ID)).resolves.toEqual(TEMPLATE)
    await expect(useCase.execute(TEMPLATE_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
