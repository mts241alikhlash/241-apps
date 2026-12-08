import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import { HtmlSanitizerService } from '@mts241alikhlash/nest-core/helpers'
import type { LetterCategoryRecord } from '../../../../category/domain/entities/letter-category.entity.js'
import type { ILetterCategoryRepository } from '../../../../category/domain/repositories/letter-category.repository.js'
import type { LetterTemplateRecord } from '../../../domain/entities/letter-template.entity.js'
import type {
  CreateLetterTemplateRepoInput,
  ILetterTemplateRepository,
} from '../../../domain/repositories/letter-template.repository.js'
import { CreateTemplateUseCase } from './create-template.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'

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

function makeDeps(category: LetterCategoryRecord | null = CATEGORY) {
  const templates = {
    create: vi.fn((input: CreateLetterTemplateRepoInput) =>
      Promise.resolve({
        id: 'tpl-1',
        ...input,
        createdAt: NOW,
        updatedAt: NOW,
        deletedAt: null,
      } satisfies LetterTemplateRecord),
    ),
  } as unknown as ILetterTemplateRepository
  const categories = {
    findById: vi.fn().mockResolvedValue(category),
  } as unknown as ILetterCategoryRepository
  const sanitizer = new HtmlSanitizerService()
  const audit = {
    execute: vi.fn().mockResolvedValue(undefined),
  } as unknown as CreateAuditLogUseCase

  return {
    templates,
    categories,
    sanitizer,
    audit,
    useCase: new CreateTemplateUseCase(templates, categories, sanitizer, audit),
  }
}

describe('CreateTemplateUseCase', () => {
  it('sanitizes bodyHtml, defaultRecipientHtml, and appendixHtml on create', async () => {
    const { useCase, audit } = makeDeps()

    const created = await useCase.execute({
      actorId: ACTOR_ID,
      categoryId: CATEGORY_ID,
      name: 'Pemberitahuan Umum',
      layoutType: 'FORMAL_LETTER',
      defaultSubject: 'Pemberitahuan',
      defaultRecipientHtml:
        '<p>Kepada Yth.</p><script>alert(1)</script><img src="https://x.test/a.png" onerror="alert(1)">',
      bodyHtml:
        '<p>Isi surat</p><script>steal()</script><table><tbody><tr><td>{{nama_siswa}}</td></tr></tbody></table>',
      hasAppendix: true,
      appendixTitle: 'Lampiran',
      appendixHtml:
        '<p>Lampiran</p><img src="https://x.test/b.png" onerror="evil()">',
    })

    expect(created.bodyHtml).toContain('<p>Isi surat</p>')
    expect(created.bodyHtml).toContain('<table>')
    expect(created.bodyHtml).not.toContain('<script>')
    expect(created.defaultRecipientHtml).not.toContain('<script>')
    expect(created.defaultRecipientHtml).not.toContain('onerror')
    expect(created.appendixHtml).not.toContain('onerror')
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-templates.create',
        resource: 'letter_template',
        resourceId: created.id,
      }),
    )
  })

  it('validates decreeSections with decreeSectionsSchema when layoutType is DECREE', async () => {
    const { useCase } = makeDeps()

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        categoryId: CATEGORY_ID,
        name: 'SK Panitia',
        layoutType: 'DECREE',
        defaultSubject: 'SK Panitia',
        decreeSections: {
          headerTitle: '',
          aboutTitle: 'PANITIA',
          considering: [],
          recalling: [],
          noticing: [],
          decisions: [],
          copies: [],
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        categoryId: CATEGORY_ID,
        name: 'SK Panitia',
        layoutType: 'DECREE',
        defaultSubject: 'SK Panitia',
        decreeSections: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    const valid = await useCase.execute({
      actorId: ACTOR_ID,
      categoryId: CATEGORY_ID,
      name: 'SK Panitia',
      layoutType: 'DECREE',
      defaultSubject: 'SK Panitia',
      decreeSections: {
        headerTitle: 'SURAT KEPUTUSAN KEPALA MADRASAH',
        aboutTitle: 'PEMBENTUKAN PANITIA',
        considering: ['Bahwa perlu panitia.'],
        recalling: ['UU Sisdiknas.'],
        noticing: ['Hasil rapat.'],
        decisions: [{ ordinal: 'KESATU', content: 'Membentuk panitia.' }],
        copies: ['Arsip'],
      },
    })
    expect(valid.layoutType).toBe('DECREE')
    expect(valid.decreeSections?.decisions).toHaveLength(1)
  })

  it('throws 404 NotFoundException when categoryId does not exist or is deleted', async () => {
    const { useCase } = makeDeps(null)

    await expect(
      useCase.execute({
        actorId: ACTOR_ID,
        categoryId: CATEGORY_ID,
        name: 'Template',
        layoutType: 'FORMAL_LETTER',
        defaultSubject: 'Perihal',
        bodyHtml: '<p>Isi</p>',
      }),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
