import { BadRequestException, ValidationPipe } from '@nestjs/common'
import {
  CreateIncomingLetterRequestDto,
  ListIncomingLettersQueryDto,
  UpdateIncomingLetterRequestDto,
} from './incoming-letter-request.dto.js'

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

describe('Incoming letter request DTOs', () => {
  it.each([
    'originLetterNumber',
    'letterDate',
    'receivedDate',
    'senderName',
    'subject',
    'urgency',
  ])(
    'rejects explicit null on non-nullable UpdateIncomingLetterRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(UpdateIncomingLetterRequestDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it.each(['receivedDate', 'urgency'])(
    'rejects explicit null on optional non-nullable CreateIncomingLetterRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(CreateIncomingLetterRequestDto, {
          originLetterNumber: '001/EXT/2026',
          letterDate: '2026-12-01',
          senderName: 'Dinas Pendidikan',
          subject: 'Undangan',
          [field]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it('accepts partial updates and allows explicit null or blank string on nullable summary', async () => {
    const partial = await parse(UpdateIncomingLetterRequestDto, {
      subject: 'Perihal Baru',
    })
    expect(partial.subject).toBe('Perihal Baru')
    expect(partial.senderName).toBeUndefined()

    const cleared = await parse(UpdateIncomingLetterRequestDto, {
      summary: '   ',
    })
    expect(cleared.summary).toBeNull()

    const nulled = await parse(UpdateIncomingLetterRequestDto, {
      summary: null,
    })
    expect(nulled.summary).toBeNull()
  })

  it('normalizes query filters and validates dispositionStatus and sortBy enums', async () => {
    const query = await parseQuery(ListIncomingLettersQueryDto, {
      page: '2',
      limit: '25',
      year: '',
      urgency: '',
      dispositionStatus: 'NONE',
      search: '   ',
      sortBy: 'agendaNumber',
      sortOrder: 'asc',
    })

    expect(query.page).toBe(2)
    expect(query.limit).toBe(25)
    expect(query.year).toBeUndefined()
    expect(query.urgency).toBeUndefined()
    expect(query.dispositionStatus).toBe('NONE')
    expect(query.search).toBeUndefined()
    expect(query.sortBy).toBe('agendaNumber')
    expect(query.sortOrder).toBe('asc')

    await expect(
      parseQuery(ListIncomingLettersQueryDto, { sortBy: 'subject' }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      parseQuery(ListIncomingLettersQueryDto, { dispositionStatus: 'UNKNOWN' }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
