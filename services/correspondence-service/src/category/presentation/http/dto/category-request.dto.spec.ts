import { BadRequestException, ValidationPipe } from '@nestjs/common'
import {
  CreateCategoryRequestDto,
  ListCategoriesQueryDto,
  SetCategorySequenceRequestDto,
  UpdateCategoryRequestDto,
} from './category-request.dto.js'

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: {
    enableImplicitConversion: true,
  },
})

const parseBody = <T>(metatype: new () => T, body: Record<string, unknown>) =>
  pipe.transform(body, { type: 'body', metatype }) as Promise<T>

const parseQuery = <T>(metatype: new () => T, query: Record<string, unknown>) =>
  pipe.transform(query, { type: 'query', metatype }) as Promise<T>

describe('Category request DTOs', () => {
  it.each(['defaultLayout', 'sequencePadding', 'isActive', 'sortOrder'])(
    'rejects explicit null on CreateCategoryRequestDto.%s with 400',
    async (field) => {
      await expect(
        parseBody(CreateCategoryRequestDto, {
          name: 'Tugas',
          code: 'STug',
          [field]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it.each([
    'name',
    'code',
    'defaultLayout',
    'sequencePadding',
    'isActive',
    'sortOrder',
  ])(
    'rejects explicit null on UpdateCategoryRequestDto.%s with 400',
    async (field) => {
      await expect(
        parseBody(UpdateCategoryRequestDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it('rejects explicit null on SetCategorySequenceRequestDto.year and lastNumber with 400', async () => {
    await expect(
      parseBody(SetCategorySequenceRequestDto, { year: null, lastNumber: 5 }),
    ).rejects.toBeInstanceOf(BadRequestException)
    await expect(
      parseBody(SetCategorySequenceRequestDto, {
        year: 2026,
        lastNumber: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('allows explicit null and empty strings on nullable category fields', async () => {
    const dto = await parseBody(UpdateCategoryRequestDto, {
      numberPattern: null,
      description: '   ',
    })

    expect(dto.numberPattern).toBeNull()
    expect(dto.description).toBeNull()
  })

  it('parses ListCategoriesQueryDto year and includeInactive safely', async () => {
    const dto = await parseQuery(ListCategoriesQueryDto, {
      year: '2026',
      includeInactive: 'true',
    })
    expect(dto.year).toBe(2026)
    expect(dto.includeInactive).toBe(true)

    const empty = await parseQuery(ListCategoriesQueryDto, {
      year: '',
    })
    expect(empty.year).toBeUndefined()

    await expect(
      parseQuery(ListCategoriesQueryDto, { year: 'abc' }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
