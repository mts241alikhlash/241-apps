import { BadRequestException, ValidationPipe } from '@nestjs/common'
import {
  CreateOutgoingLetterRequestDto,
  ListOutgoingLettersQueryDto,
  ReserveOutgoingLetterRequestDto,
  VoidOutgoingLetterRequestDto,
} from './outgoing-letter-request.dto.js'
import { UpdateOutgoingLetterRequestDto } from './update-outgoing-letter-request.dto.js'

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
const SIGNER_ID = '33333333-3333-4333-8333-333333333333'
const TEMPLATE_ID = '44444444-4444-4444-8444-444444444444'

describe('Outgoing letter request DTOs', () => {
  it.each([
    'mode',
    'layoutType',
    'letterDate',
    'city',
    'subject',
    'attachmentLabel',
    'showRecipientBlock',
    'showBasmalah',
    'showHijriDate',
    'showClosingMotto',
    'hasAppendix',
    'useDigitalSignature',
    'useDigitalStamp',
    'issueImmediately',
  ])(
    'rejects explicit null on CreateOutgoingLetterRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(CreateOutgoingLetterRequestDto, {
          categoryId: CATEGORY_ID,
          subject: 'Pemberitahuan Ujian',
          [field]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it.each([
    'categoryId',
    'mode',
    'layoutType',
    'letterDate',
    'city',
    'subject',
    'attachmentLabel',
    'showRecipientBlock',
    'showBasmalah',
    'showHijriDate',
    'showClosingMotto',
    'hasAppendix',
    'useDigitalSignature',
    'useDigitalStamp',
  ])(
    'rejects explicit null on UpdateOutgoingLetterRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(UpdateOutgoingLetterRequestDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it.each(['mode', 'layoutType', 'letterDate', 'city', 'subject'])(
    'rejects explicit null on ReserveOutgoingLetterRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(ReserveOutgoingLetterRequestDto, {
          categoryId: CATEGORY_ID,
          [field]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it('rejects RESERVED_ONLY on CreateOutgoingLetterRequestDto and allows optional empty subject on Reserve', async () => {
    await expect(
      parse(CreateOutgoingLetterRequestDto, {
        categoryId: CATEGORY_ID,
        mode: 'RESERVED_ONLY',
        subject: 'Subjek',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    const reserved = await parse(ReserveOutgoingLetterRequestDto, {
      categoryId: CATEGORY_ID,
    })
    expect(reserved.categoryId).toBe(CATEGORY_ID)
    expect(reserved.subject).toBeUndefined()
  })

  it('allows explicit null on nullable outgoing letter fields', async () => {
    const dto = await parse(UpdateOutgoingLetterRequestDto, {
      templateId: null,
      hijriDateText: null,
      recipientSummary: '   ',
      recipientHtml: null,
      bodyHtml: null,
      decreeSections: null,
      appendixTitle: '',
      appendixHtml: null,
      signerId: null,
      subjectEntityType: null,
      subjectEntityId: null,
      notes: '  ',
    })

    expect(dto.templateId).toBeNull()
    expect(dto.hijriDateText).toBeNull()
    expect(dto.recipientSummary).toBeNull()
    expect(dto.recipientHtml).toBeNull()
    expect(dto.bodyHtml).toBeNull()
    expect(dto.decreeSections).toBeNull()
    expect(dto.appendixTitle).toBeNull()
    expect(dto.appendixHtml).toBeNull()
    expect(dto.signerId).toBeNull()
    expect(dto.subjectEntityType).toBeNull()
    expect(dto.subjectEntityId).toBeNull()
    expect(dto.notes).toBeNull()
  })

  it('allows omitting subject on CreateOutgoingLetterRequestDto when templateId is provided', async () => {
    const dto = await parse(CreateOutgoingLetterRequestDto, {
      categoryId: CATEGORY_ID,
      templateId: TEMPLATE_ID,
      signerId: SIGNER_ID,
    })
    expect(dto.templateId).toBe(TEMPLATE_ID)
    expect(dto.subject).toBeUndefined()

    await expect(
      parse(CreateOutgoingLetterRequestDto, {
        categoryId: CATEGORY_ID,
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('normalizes query filters and validates sortBy/sortOrder/voidReason', async () => {
    const query = await parseQuery(ListOutgoingLettersQueryDto, {
      page: '2',
      limit: '25',
      year: '',
      categoryId: '',
      status: '',
      search: '   ',
      sortBy: 'letterNumber',
      sortOrder: 'asc',
    })
    expect(query.page).toBe(2)
    expect(query.limit).toBe(25)
    expect(query.year).toBeUndefined()
    expect(query.categoryId).toBeUndefined()
    expect(query.status).toBeUndefined()
    expect(query.search).toBeUndefined()
    expect(query.sortBy).toBe('letterNumber')
    expect(query.sortOrder).toBe('asc')

    await expect(
      parseQuery(ListOutgoingLettersQueryDto, { sortBy: 'subject' }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      parse(VoidOutgoingLetterRequestDto, { voidReason: '' }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      parse(VoidOutgoingLetterRequestDto, { voidReason: null }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
