import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { LetterCategoryRecord } from '../../../../category/domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import type {
  CreateLetterTemplateRepoInput,
  ILetterTemplateRepository,
} from '../../../domain/repositories/letter-template.repository.js'
import { DuplicateTemplateUseCase } from './duplicate-template.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const TEMPLATE_ID = '33333333-3333-4333-8333-333333333333'

const CATEGORY: LetterCategoryRecord = {
  id: CATEGORY_ID,
  name: 'Keputusan',
  code: 'SKep',
  defaultLayout: 'DECREE',
  numberPattern: null,
  sequencePadding: 3,
  description: null,
  isActive: true,
  sortOrder: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

const SOURCE: LetterTemplateRecord = {
  id: TEMPLATE_ID,
  categoryId: CATEGORY_ID,
  name: 'SK Panitia',
  layoutType: 'DECREE',
  entitySource: 'EMPLOYEES_MULTI',
  defaultSubject: 'Pembentukan Panitia',
  defaultAttachmentLabel: '1 berkas',
  showRecipientBlock: false,
  defaultRecipientHtml: null,
  showBasmalah: true,
  showHijriDate: true,
  showClosingMotto: false,
  bodyHtml: '<p></p>',
  decreeSections: {
    headerTitle: 'SURAT KEPUTUSAN',
    aboutTitle: 'PANITIA',
    considering: ['Pertimbangan 1'],
    recalling: ['Dasar 1'],
    noticing: ['Perhatian 1'],
    decisions: [{ ordinal: 'KESATU', content: 'Menetapkan panitia.' }],
    copies: ['Arsip'],
  },
  hasAppendix: true,
  appendixTitle: 'SUSUNAN PANITIA',
  appendixHtml: '<p>{{tabel_pegawai}}</p>',
  isActive: true,
  createdById: '99999999-9999-4999-8999-999999999999',
  updatedById: '99999999-9999-4999-8999-999999999999',
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('DuplicateTemplateUseCase', () => {
  it('copies all fields with suffix " (Salinan)" and logs audit', async () => {
    const create = vi.fn((input: CreateLetterTemplateRepoInput) =>
      Promise.resolve({
        id: 'tpl-copy',
        ...input,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      } satisfies LetterTemplateRecord),
    )
    const templates = {
      findById: vi.fn().mockResolvedValue(SOURCE),
      create,
    } as unknown as ILetterTemplateRepository
    const categories = {
      findById: vi.fn().mockResolvedValue(CATEGORY),
    } as unknown as ILetterCategoryRepository
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new DuplicateTemplateUseCase(templates, categories, audit)
    const duplicated = await useCase.execute(TEMPLATE_ID, ACTOR_ID)

    expect(duplicated.name).toBe('SK Panitia (Salinan)')
    expect(duplicated.categoryId).toBe(SOURCE.categoryId)
    expect(duplicated.layoutType).toBe(SOURCE.layoutType)
    expect(duplicated.entitySource).toBe(SOURCE.entitySource)
    expect(duplicated.defaultSubject).toBe(SOURCE.defaultSubject)
    expect(duplicated.defaultAttachmentLabel).toBe(
      SOURCE.defaultAttachmentLabel,
    )
    expect(duplicated.showRecipientBlock).toBe(SOURCE.showRecipientBlock)
    expect(duplicated.showBasmalah).toBe(SOURCE.showBasmalah)
    expect(duplicated.showHijriDate).toBe(SOURCE.showHijriDate)
    expect(duplicated.showClosingMotto).toBe(SOURCE.showClosingMotto)
    expect(duplicated.bodyHtml).toBe(SOURCE.bodyHtml)
    expect(duplicated.decreeSections).toEqual(SOURCE.decreeSections)
    expect(duplicated.hasAppendix).toBe(SOURCE.hasAppendix)
    expect(duplicated.appendixTitle).toBe(SOURCE.appendixTitle)
    expect(duplicated.appendixHtml).toBe(SOURCE.appendixHtml)
    expect(duplicated.isActive).toBe(SOURCE.isActive)
    expect(duplicated.createdById).toBe(ACTOR_ID)
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-templates.duplicate',
        resource: 'letter_template',
        resourceId: duplicated.id,
      }),
    )
  })

  it('throws 404 when source template is not found', async () => {
    const templates = {
      findById: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
    } as unknown as ILetterTemplateRepository
    const categories = {
      findById: vi.fn(),
    } as unknown as ILetterCategoryRepository
    const audit = { execute: vi.fn() } as unknown as CreateAuditLogUseCase

    const useCase = new DuplicateTemplateUseCase(templates, categories, audit)
    await expect(useCase.execute(TEMPLATE_ID, ACTOR_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
