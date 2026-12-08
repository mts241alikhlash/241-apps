import { NotFoundException } from '@nestjs/common'
import type { IncomingLetterRecord } from '../../../domain/entities/incoming-letter.entity.js'
import type { IIncomingLetterRepository } from '../../../domain/repositories/incoming-letter.repository.js'
import { GetIncomingLetterUseCase } from './get-incoming-letter.use-case.js'

const LETTER_ID = '66666666-6666-4666-8666-666666666666'

describe('GetIncomingLetterUseCase', () => {
  it('returns incoming letter detail and throws NotFoundException when missing', async () => {
    const sample = {
      id: LETTER_ID,
      dispositions: [],
    } as unknown as IncomingLetterRecord
    const useCase = new GetIncomingLetterUseCase({
      findById: vi
        .fn()
        .mockResolvedValueOnce(sample)
        .mockResolvedValueOnce(null),
    } as unknown as IIncomingLetterRepository)

    await expect(useCase.execute(LETTER_ID)).resolves.toBe(sample)
    await expect(useCase.execute(LETTER_ID)).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
