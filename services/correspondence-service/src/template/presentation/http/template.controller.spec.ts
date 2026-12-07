import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { CreateTemplateUseCase } from '../../application/use-cases/create-template/create-template.use-case.js'
import type { DeleteTemplateUseCase } from '../../application/use-cases/delete-template/delete-template.use-case.js'
import type { DuplicateTemplateUseCase } from '../../application/use-cases/duplicate-template/duplicate-template.use-case.js'
import type { GetTemplateUseCase } from '../../application/use-cases/get-template/get-template.use-case.js'
import type { ListTemplatesUseCase } from '../../application/use-cases/list-templates/list-templates.use-case.js'
import type { UpdateTemplateUseCase } from '../../application/use-cases/update-template/update-template.use-case.js'
import type { LetterTemplateRecord } from '../../domain/entities/letter-template.entity.js'
import { TemplateController } from './template.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'kepalatu',
  sessionId: 'session-1',
  roles: ['HEAD_OF_ADMINISTRATION'],
}

const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const TEMPLATE_ID = '33333333-3333-4333-8333-333333333333'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_TEMPLATE: LetterTemplateRecord = {
  id: TEMPLATE_ID,
  categoryId: CATEGORY_ID,
  name: 'Pemberitahuan Umum',
  layoutType: 'FORMAL_LETTER',
  entitySource: 'NONE',
  defaultSubject: 'Pemberitahuan Kegiatan',
  defaultAttachmentLabel: '-',
  showRecipientBlock: true,
  defaultRecipientHtml: '<p>Kepada Yth.</p>',
  showBasmalah: false,
  showHijriDate: true,
  showClosingMotto: true,
  bodyHtml: '<p>Isi</p>',
  decreeSections: null,
  hasAppendix: false,
  appendixTitle: null,
  appendixHtml: null,
  isActive: true,
  createdById: ACTOR.id,
  updatedById: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('TemplateController', () => {
  it('lists, gets, creates, updates, deletes, duplicates, and omits deletedAt', async () => {
    const controller = new TemplateController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_TEMPLATE]),
      } as unknown as ListTemplatesUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_TEMPLATE),
      } as unknown as GetTemplateUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_TEMPLATE),
      } as unknown as CreateTemplateUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_TEMPLATE),
      } as unknown as UpdateTemplateUseCase,
      {
        execute: vi.fn().mockResolvedValue(undefined),
      } as unknown as DeleteTemplateUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          ...SAMPLE_TEMPLATE,
          name: 'Pemberitahuan Umum (Salinan)',
        }),
      } as unknown as DuplicateTemplateUseCase,
    )

    const listed = await controller.list({ categoryId: CATEGORY_ID })
    expect(listed).toHaveLength(1)
    expect(listed[0]).not.toHaveProperty('deletedAt')

    const got = await controller.findOne(TEMPLATE_ID)
    expect(got.id).toBe(TEMPLATE_ID)
    expect(got).not.toHaveProperty('deletedAt')

    const created = await controller.create(ACTOR, {
      categoryId: CATEGORY_ID,
      name: SAMPLE_TEMPLATE.name,
      layoutType: 'FORMAL_LETTER',
      defaultSubject: SAMPLE_TEMPLATE.defaultSubject,
      bodyHtml: SAMPLE_TEMPLATE.bodyHtml,
    })
    expect(created.id).toBe(TEMPLATE_ID)

    const updated = await controller.update(ACTOR, TEMPLATE_ID, {
      name: 'Pemberitahuan Baru',
    })
    expect(updated.id).toBe(TEMPLATE_ID)

    await expect(controller.remove(ACTOR, TEMPLATE_ID)).resolves.toBeUndefined()

    const duplicated = await controller.duplicate(ACTOR, TEMPLATE_ID)
    expect(duplicated.name).toBe('Pemberitahuan Umum (Salinan)')
  })
})
