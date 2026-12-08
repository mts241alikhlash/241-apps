import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { UpdateSettingRequestDto } from './update-setting-request.dto.js'

const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: {
    enableImplicitConversion: true,
  },
})

const parse = (body: Record<string, unknown>) =>
  pipe.transform(body, {
    type: 'body',
    metatype: UpdateSettingRequestDto,
  }) as Promise<UpdateSettingRequestDto>

describe('UpdateSettingRequestDto', () => {
  it.each([
    'institutionCode',
    'defaultCity',
    'arabicInstitutionName',
    'institutionTitle',
    'addressLines',
    'closingMottoArabic',
    'defaultNumberPattern',
  ])('rejects explicit null on non-nullable %s with 400', async (field) => {
    await expect(parse({ [field]: null })).rejects.toBeInstanceOf(
      BadRequestException,
    )
  })

  it('allows explicit null and empty string on nullable fields', async () => {
    const dto = await parse({
      phone: null,
      email: '',
      accreditationBar: '   ',
    })

    expect(dto.phone).toBeNull()
    expect(dto.email).toBeNull()
    expect(dto.accreditationBar).toBeNull()
  })

  it('allows partial update with omitted optional fields', async () => {
    const dto = await parse({
      institutionCode: 'MTs-241',
      defaultCity: 'Bandung',
    })

    expect(dto.institutionCode).toBe('MTs-241')
    expect(dto.defaultCity).toBe('Bandung')
    expect(dto.phone).toBeUndefined()
  })
})
