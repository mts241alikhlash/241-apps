import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import type { LetterCategoryRecord } from '../../../../category/domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import type {
  ILetterTemplateRepository,
  UpdateLetterTemplateRepoInput,
} from '../../../domain/repositories/letter-template.repository.js'
import { UpdateTemplateUseCase } from './update-template.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const TEMPLATE_ID = '33333333-3333-4333-8333-333333333333'

const CATEGORY: LetterCategoryRecord = {
  id: CATEGORY_ID,
  name: 'Pemberitahuan',
  code: 'SPem',
  defaultLayout: 'FORMAL_LETTER',
  numberPattern: null,
  sequencePadding: 3,
  description: null,
  isActive: true,
  sortOrder: 5,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

const EXISTING: LetterTemplateRecord = {
  id: TEMPLATE_ID,
  categoryId: CATEGORY_ID,
  name: 'Pemberitahuan Umum',
  layoutType: 'FORMAL_LETTER',
  entitySource: 'NONE',
  defaultSubject: 'Pemberitahuan',
  defaultAttachmentLabel: '-',
  showRecipientBlock: true,
  defaultRecipientHtml: '<p>Yth.</p>',
  showBasmalah: false,
  showHijriDate: true,
  showClosingMotto: true,
  bodyHtml: '<p>Lama</p>',
  decreeSections: null,
  hasAppendix: false,
  appendixTitle: null,
  appendixHtml: null,
  isActive: true,
  createdById: ACTOR_ID,
  updatedById: ACTOR_ID,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('UpdateTemplateUseCase', () => {
  it('sanitizes updated HTML fields and validates decreeSections when layoutType becomes DECREE', async () => {
    const templates = {
      findById: vi.fn().mockResolvedValue(EXISTING),
      update: vi.fn((_id: string, input: UpdateLetterTemplateRepoInput) =>
        Promise.resolve({ ...EXISTING, ...input }),
      ),
    } as unknown as ILetterTemplateRepository
    const categories = {
      findById: vi.fn().mockResolvedValue(CATEGORY),
    } as unknown as ILetterCategoryRepository
    const sanitizer = new HtmlSanitizerService()
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateTemplateUseCase(
      templates,
      categories,
      sanitizer,
      audit,
    )

    const updated = await useCase.execute({
      id: TEMPLATE_ID,
      actorId: ACTOR_ID,
      bodyHtml: '<p>Baru</p><script>alert(1)</script>',
      defaultRecipientHtml:
        '<p>Wali</p><img src="https://x.test/x.png" onerror="x()">',
      appendixHtml: '<p>Lamp</p><script>bad()</script>',
    })

    expect(updated.bodyHtml).toBe('<p>Baru</p>')
    expect(updated.defaultRecipientHtml).not.toContain('onerror')
    expect(updated.appendixHtml).toBe('<p>Lamp</p>')

    await expect(
      useCase.execute({
        id: TEMPLATE_ID,
        actorId: ACTOR_ID,
        layoutType: 'DECREE',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('throws 404 when template or target categoryId is missing', async () => {
    const templates = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(EXISTING),
      update: vi.fn(),
    } as unknown as ILetterTemplateRepository
    const categories = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as ILetterCategoryRepository
    const sanitizer = new HtmlSanitizerService()
    const audit = { execute: vi.fn() } as unknown as CreateAuditLogUseCase

    const useCase = new UpdateTemplateUseCase(
      templates,
      categories,
      sanitizer,
      audit,
    )

    await expect(
      useCase.execute({ id: TEMPLATE_ID, actorId: ACTOR_ID, name: 'X' }),
    ).rejects.toBeInstanceOf(NotFoundException)

    await expect(
      useCase.execute({
        id: TEMPLATE_ID,
        actorId: ACTOR_ID,
        categoryId: '99999999-9999-4999-8999-999999999999',
      }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
