import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { SearchLookupQueryDto } from './lookup-query.dto.js'

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: {
    enableImplicitConversion: true,
  },
})

const parseQuery = (query: Record<string, unknown>) =>
  pipe.transform(query, {
    type: 'query',
    metatype: SearchLookupQueryDto,
  }) as Promise<SearchLookupQueryDto>

describe('SearchLookupQueryDto', () => {
  it('parses valid search and limit and normalizes empty query values', async () => {
    const empty = await parseQuery({ search: '   ', limit: '' })
    expect(empty.search).toBeUndefined()
    expect(empty.limit).toBeUndefined()

    const valid = await parseQuery({ search: 'Ahmad', limit: '25' })
    expect(valid.search).toBe('Ahmad')
    expect(valid.limit).toBe(25)
  })

  it('rejects out-of-range limit or overlong search', async () => {
    await expect(parseQuery({ limit: '0' })).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(parseQuery({ limit: '201' })).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(
      parseQuery({ search: 'a'.repeat(101) }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
