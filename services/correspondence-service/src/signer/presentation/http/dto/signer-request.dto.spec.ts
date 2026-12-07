import { BadRequestException, ValidationPipe } from '@nestjs/common'
import {
  CreateSignerRequestDto,
  UpdateSignerRequestDto,
} from './signer-request.dto.js'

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

describe('Signer request DTOs', () => {
  it.each(['isDefault', 'isActive'])(
    'rejects explicit null on CreateSignerRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(CreateSignerRequestDto, {
          name: 'H. Ahmad Fauzi',
          title: 'Kepala Madrasah',
          [field]: null,
        }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it.each(['name', 'title', 'isDefault', 'isActive'])(
    'rejects explicit null on UpdateSignerRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(UpdateSignerRequestDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it('allows explicit null on nullable signer fields', async () => {
    const dto = await parse(UpdateSignerRequestDto, {
      employeeId: null,
      userId: null,
      nip: null,
    })

    expect(dto.employeeId).toBeNull()
    expect(dto.userId).toBeNull()
    expect(dto.nip).toBeNull()
  })
})
