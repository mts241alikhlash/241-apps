import { NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { DeleteIncomingLetterUseCase } from './delete-incoming-letter.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const LETTER_ID = '66666666-6666-4666-8666-666666666666'

describe('DeleteIncomingLetterUseCase', () => {
  it('soft-deletes existing incoming letter, writes audit, and throws 404 when absent', async () => {
    const softDelete = vi.fn().mockResolvedValue(undefined)
    const auditExecute = vi.fn().mockResolvedValue(undefined)
    const sample = {
      id: LETTER_ID,
      agendaYear: 2026,
      agendaNumber: 4,
      subject: 'Undangan',
    } as IncomingLetterRecord

    const useCase = new DeleteIncomingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(sample)
          .mockResolvedValueOnce(null),
        softDelete,
      } as unknown as IIncomingLetterRepository,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    await useCase.execute(LETTER_ID, ACTOR_ID)

    expect(softDelete).toHaveBeenCalledWith(LETTER_ID, ACTOR_ID)
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-incoming.delete',
        resource: 'incoming_letter',
        resourceId: LETTER_ID,
      }),
    )

    await expect(useCase.execute(LETTER_ID, ACTOR_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
