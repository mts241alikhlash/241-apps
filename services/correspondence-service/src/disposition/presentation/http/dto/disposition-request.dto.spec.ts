import { BadRequestException, ValidationPipe } from '@nestjs/common'
import {
  CreateDispositionRequestDto,
  ListMyDispositionsQueryDto,
  UpdateDispositionRequestDto,
  UpdateMyDispositionRequestDto,
} from './disposition-request.dto.js'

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

const VALID_UUID = '22222222-2222-4222-8222-222222222222'

describe('Disposition request DTOs', () => {
  it.each(['instruction', 'status'])(
    'rejects explicit null on non-nullable UpdateDispositionRequestDto.%s with 400',
    async (field) => {
      await expect(
        parse(UpdateDispositionRequestDto, { [field]: null }),
      ).rejects.toBeInstanceOf(BadRequestException)
    },
  )

  it('rejects explicit null on non-nullable UpdateMyDispositionRequestDto.status and rejects disallowed fields', async () => {
    await expect(
      parse(UpdateMyDispositionRequestDto, { status: null }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      parse(UpdateMyDispositionRequestDto, {
        status: 'DONE',
        instruction: 'Should not be accepted here',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)

    await expect(
      parse(UpdateDispositionRequestDto, {
        status: 'DONE',
        assigneeUserId: VALID_UUID,
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('validates CreateDispositionRequestDto and normalizes blank nullable fields to null', async () => {
    const created = await parse(CreateDispositionRequestDto, {
      assigneeUserId: VALID_UUID,
      assigneeName: '   ',
      assigneePosition: '   ',
      instruction: 'Hadiri rapat',
      dueDate: '',
    })

    expect(created.assigneeUserId).toBe(VALID_UUID)
    expect(created.assigneeName).toBeNull()
    expect(created.assigneePosition).toBeNull()
    expect(created.dueDate).toBeNull()

    await expect(
      parse(CreateDispositionRequestDto, {
        assigneeUserId: 'not-a-uuid',
        instruction: 'Hadiri rapat',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('allows clearing nullable fields on update DTOs and validates query filters', async () => {
    const updated = await parse(UpdateDispositionRequestDto, {
      dueDate: null,
      completionNote: '   ',
    })
    expect(updated.dueDate).toBeNull()
    expect(updated.completionNote).toBeNull()
    expect(updated.status).toBeUndefined()
    expect(updated.instruction).toBeUndefined()

    const updatedMine = await parse(UpdateMyDispositionRequestDto, {
      status: 'IN_PROGRESS',
      completionNote: '',
    })
    expect(updatedMine.status).toBe('IN_PROGRESS')
    expect(updatedMine.completionNote).toBeNull()

    const query = await parseQuery(ListMyDispositionsQueryDto, {
      page: '1',
      limit: '20',
      status: '',
      search: '   ',
    })
    expect(query.status).toBeUndefined()
    expect(query.search).toBeUndefined()
  })
})
