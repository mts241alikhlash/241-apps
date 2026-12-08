import { BadRequestException, ValidationPipe } from '@nestjs/common'
import {
  CreateTemplateRequestDto,
  ListTemplatesQueryDto,
  UpdateTemplateRequestDto,
} from './template-request.dto.js'

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: {
    enableImplicitConversion: true,
  },
})

const parse = <T>(metatype: new () => T, body: Record<string, unknown>) =>
  pipe.transform(body, { type: 'body', metatype }) as Promise<T>

const parseQuery = <T>(metatype: new () => T, query: Record<string, unknown>) =>
  pipe.transform(query, { type: 'query', metatype }) as Promise<T>

const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'

describe('Template request DTOs', () => {
  it.each([
    'entitySource',
    'defaultAttachmentLabel',
    'showRecipientBlock',
    'showBasmalah',
    'showHijriDate',
    'showClosingMotto',
    'bodyHtml',
    'hasAppendix',
    'isActive',
  ])(
    'rejects explicit null on CreateTemplateRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(CreateTemplateRequestDto, {
          categoryId: CATEGORY_ID,
          name: 'Pemberitahuan',
          layoutType: 'FORMAL_LETTER',
          defaultSubject: 'Perihal',
          bodyHtml: '<p>Isi</p>',
          [field]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it.each([
    'categoryId',
    'name',
    'layoutType',
    'entitySource',
    'defaultSubject',
    'defaultAttachmentLabel',
    'showRecipientBlock',
    'showBasmalah',
    'showHijriDate',
    'showClosingMotto',
    'bodyHtml',
    'hasAppendix',
    'isActive',
  ])(
    'rejects explicit null on UpdateTemplateRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(UpdateTemplateRequestDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it('allows explicit null on nullable template fields', async () => {
    const dto = await parse(UpdateTemplateRequestDto, {
      defaultRecipientHtml: null,
      decreeSections: null,
      appendixTitle: '   ',
      appendixHtml: null,
    })

    expect(dto.defaultRecipientHtml).toBeNull()
    expect(dto.decreeSections).toBeNull()
    expect(dto.appendixTitle).toBeNull()
    expect(dto.appendixHtml).toBeNull()
  })

  it('allows omitting bodyHtml when layoutType is DECREE and requires it for FORMAL_LETTER', async () => {
    const decreeDto = await parse(CreateTemplateRequestDto, {
      categoryId: CATEGORY_ID,
      name: 'SK Panitia',
      layoutType: 'DECREE',
      defaultSubject: 'SK Panitia',
      decreeSections: {
        headerTitle: 'SURAT KEPUTUSAN',
        aboutTitle: 'PANITIA',
        decisions: [{ ordinal: 'KESATU', content: 'Menetapkan.' }],
      },
    })
    expect(decreeDto.layoutType).toBe('DECREE')

    await expect(
      parse(CreateTemplateRequestDto, {
        categoryId: CATEGORY_ID,
        name: 'Pemberitahuan',
        layoutType: 'FORMAL_LETTER',
        defaultSubject: 'Perihal',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('rejects non-object decreeSections and normalizes empty query filters', async () => {
    await expect(
      parse(CreateTemplateRequestDto, {
        categoryId: CATEGORY_ID,
        name: 'SK Panitia',
        layoutType: 'DECREE',
        defaultSubject: 'SK Panitia',
        decreeSections: 'invalid',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    const query = await parseQuery(ListTemplatesQueryDto, {
      categoryId: '',
      layoutType: '',
      search: '   ',
      includeInactive: 'true',
    })
    expect(query.categoryId).toBeUndefined()
    expect(query.layoutType).toBeUndefined()
    expect(query.search).toBeUndefined()
    expect(query.includeInactive).toBe(true)
  })
})
