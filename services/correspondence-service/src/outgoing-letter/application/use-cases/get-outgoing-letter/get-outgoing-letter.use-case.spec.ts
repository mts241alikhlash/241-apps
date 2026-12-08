import { NotFoundException } from '@nestjs/common'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { GetOutgoingLetterUseCase } from './get-outgoing-letter.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('GetOutgoingLetterUseCase', () => {
  it('returns letter when found and throws 404 when missing', async () => {
    const record = {
      id: 'letter-1',
      createdAt: NOW,
      updatedAt: NOW,
    } as OutgoingLetterRecord
    const findById = vi
      .fn()
      .mockResolvedValueOnce(record)
      .mockResolvedValueOnce(null)

    const useCase = new GetOutgoingLetterUseCase({
      findById,
    } as unknown as IOutgoingLetterRepository)

    await expect(useCase.execute('letter-1')).resolves.toBe(record)
    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
