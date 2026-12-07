import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import type { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'
import { DeleteTemplateUseCase } from './delete-template.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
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

describe('DeleteTemplateUseCase', () => {
  it('soft-deletes template and logs audit, or throws 404 when missing', async () => {
    const repo = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(TEMPLATE),
      softDelete: vi.fn().mockResolvedValue(undefined),
    } as unknown as ILetterTemplateRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase
    const useCase = new DeleteTemplateUseCase(repo, audit)

    await expect(useCase.execute(TEMPLATE_ID, ACTOR_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )

    await useCase.execute(TEMPLATE_ID, ACTOR_ID)
    expect(repo.softDelete).toHaveBeenCalledWith(TEMPLATE_ID)
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-templates.delete',
        resource: 'letter_template',
        resourceId: TEMPLATE_ID,
      }),
    )
  })
})
