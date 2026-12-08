import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { DashboardQueryDto } from './dashboard-query.dto.js'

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
    metatype: DashboardQueryDto,
  }) as Promise<DashboardQueryDto>

describe('DashboardQueryDto', () => {
  it('parses valid year and normalizes empty string to undefined', async () => {
    expect((await parseQuery({ year: '' })).year).toBeUndefined()
    expect((await parseQuery({ year: '2026' })).year).toBe(2026)
  })

  it('rejects out-of-range year or invalid non-integer year', async () => {
    await expect(parseQuery({ year: '1999' })).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(parseQuery({ year: '2101' })).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(parseQuery({ year: 'abc' })).rejects.toBeInstanceOf(
      BadRequestException,
    )
  })
})
