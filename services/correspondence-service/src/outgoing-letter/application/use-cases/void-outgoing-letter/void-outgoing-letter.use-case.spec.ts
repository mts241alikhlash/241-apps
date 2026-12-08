import { BadRequestException, ConflictException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { VoidOutgoingLetterUseCase } from './void-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

function makeLetter(status: 'DRAFT' | 'RESERVED' | 'ISSUED' | 'VOID') {
  return {
    id: 'letter-1',
    status,
    letterNumber: status === 'DRAFT' ? null : '001/PPI-MTs/SPem/XII/2026',
    createdAt: NOW,
    updatedAt: NOW,
  } as OutgoingLetterRecord
}

describe('VoidOutgoingLetterUseCase', () => {
  it('voids RESERVED and ISSUED letters with non-blank reason and logs audit', async () => {
    const markVoid = vi
      .fn()
      .mockResolvedValueOnce({
        ...makeLetter('RESERVED'),
        status: 'VOID',
        voidReason: 'Salah kategori',
      })
      .mockResolvedValueOnce({
        ...makeLetter('ISSUED'),
        status: 'VOID',
        voidReason: 'Revisi redaksi',
      })
    const audit = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as CreateAuditLogUseCase

    const useCase = new VoidOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(makeLetter('RESERVED'))
          .mockResolvedValueOnce(makeLetter('ISSUED')),
        markVoid,
      } as unknown as IOutgoingLetterRepository,
      audit,
    )

    const voidedReserved = await useCase.execute({
      id: 'letter-1',
      actorId: ACTOR_ID,
      voidReason: '  Salah kategori  ',
    })
    expect(voidedReserved.status).toBe('VOID')

    const voidedIssued = await useCase.execute({
      id: 'letter-1',
      actorId: ACTOR_ID,
      voidReason: 'Revisi redaksi',
    })
    expect(voidedIssued.status).toBe('VOID')
    expect(audit.execute).toHaveBeenCalledTimes(2)
  })

  it('rejects DRAFT or VOID with 409 and blank voidReason with 400', async () => {
    const useCase = new VoidOutgoingLetterUseCase(
      {
        findById: vi
          .fn()
          .mockResolvedValueOnce(makeLetter('DRAFT'))
          .mockResolvedValueOnce(makeLetter('VOID'))
          .mockResolvedValueOnce(makeLetter('ISSUED')),
        markVoid: vi.fn(),
      } as unknown as IOutgoingLetterRepository,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      useCase.execute({
        id: 'letter-1',
        actorId: ACTOR_ID,
        voidReason: 'Alasan',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(
      useCase.execute({
        id: 'letter-1',
        actorId: ACTOR_ID,
        voidReason: 'Alasan',
      }),
    ).rejects.toBeInstanceOf(ConflictException)

    await expect(
      useCase.execute({
        id: 'letter-1',
        actorId: ACTOR_ID,
        voidReason: '   ',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
