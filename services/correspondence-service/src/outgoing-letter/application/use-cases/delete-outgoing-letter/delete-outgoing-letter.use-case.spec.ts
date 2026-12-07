import { ConflictException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { DeleteOutgoingLetterUseCase } from './delete-outgoing-letter.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

describe('DeleteOutgoingLetterUseCase', () => {
  it('soft-deletes DRAFT letter and rejects RESERVED, ISSUED, VOID with 409', async () => {
    const softDelete = vi.fn().mockResolvedValue(undefined)
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new DeleteOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce({
            id: 'l-1',
            status: 'DRAFT',
            subject: 'Draf',
          })
          .mockResolvedValueOnce({
            id: 'l-2',
            status: 'RESERVED',
          })
          .mockResolvedValueOnce({
            id: 'l-3',
            status: 'ISSUED',
          })
          .mockResolvedValueOnce({
            id: 'l-4',
            status: 'VOID',
          })
          .mockResolvedValueOnce(null),
        softDelete,
      } as unknown as IOutgoingLetterRepository,
      audit,
    )

    await useCase.execute('l-1', ACTOR_ID)
    expect(softDelete).toHaveBeenCalledWith('l-1', ACTOR_ID)
    expect(audit.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'correspondence-letters.delete',
        resourceId: 'l-1',
      }),
    )

    await expect(useCase.execute('l-2', ACTOR_ID)).rejects.toBeInstanceOf(
      ConflictException,
    )
    await expect(useCase.execute('l-3', ACTOR_ID)).rejects.toBeInstanceOf(
      ConflictException,
    )
    await expect(useCase.execute('l-4', ACTOR_ID)).rejects.toBeInstanceOf(
      ConflictException,
    )
    await expect(useCase.execute('missing', ACTOR_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
