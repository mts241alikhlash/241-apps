import { Test, TestingModule } from '@nestjs/testing'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { BulkGenerateReportCardsUseCase } from '../bulk-generate-report-cards/bulk-generate-report-cards.use-case.js'
import { GetReportCardsUseCase } from './get-report-cards.use-case.js'
import type { GetReportCardsInput } from './get-report-cards.input.js'

describe('GetReportCardsUseCase', () => {
  let useCase: GetReportCardsUseCase

  const mockRepo = { findAll: vi.fn() }
  const mockBulk = { execute: vi.fn() }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetReportCardsUseCase,
        { provide: IReportCardRepository, useValue: mockRepo },
        { provide: BulkGenerateReportCardsUseCase, useValue: mockBulk },
      ],
    }).compile()

    useCase = module.get<GetReportCardsUseCase>(GetReportCardsUseCase)
    vi.clearAllMocks()
  })

  it('should be defined', () => {
    expect(useCase).toBeDefined()
  })

  describe('execute', () => {
    it('should return repository result', async () => {
      const query: GetReportCardsInput = { page: 1, limit: 10 }
      const expected = {
        data: [{ id: 'rap-1' }],
        total: 1,
        page: 1,
        limit: 10,
      }
      mockRepo.findAll.mockResolvedValue(expected)

      const result = await useCase.execute(query)

      expect(mockRepo.findAll).toHaveBeenCalledWith(query)
      expect(result).toEqual(expected)
    })

    it('passes the classroom list of a grade to the repository', async () => {
      mockRepo.findAll.mockResolvedValue({ data: [], total: 0 })

      await useCase.execute({
        page: 1,
        limit: 10,
        semesterId: 'sem-1',
        classroomIds: ['cls-1', 'cls-2'],
      })

      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ classroomIds: ['cls-1', 'cls-2'] }),
      )
    })
  })
})
