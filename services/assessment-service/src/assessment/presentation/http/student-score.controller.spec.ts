import { Test, TestingModule } from '@nestjs/testing'
import { CreateStudentScoreDto } from './dto/request/create-student-score.dto.js'
import { UpdateStudentScoreDto } from './dto/request/update-student-score.dto.js'
import { BulkUpsertStudentScoreDto } from './dto/request/bulk-upsert-student-score.dto.js'
import { StudentScoreRosterQueryDto } from './dto/request/student-score-roster-query.dto.js'
import { GetStudentScoresUseCase } from '../../application/use-cases/get-student-scores/get-student-scores.use-case.js'
import { GetMyStudentScoresUseCase } from '../../application/use-cases/get-my-student-scores/get-my-student-scores.use-case.js'
import { GetStudentScoreByIdUseCase } from '../../application/use-cases/get-student-score-by-id/get-student-score-by-id.use-case.js'
import { CreateStudentScoreUseCase } from '../../application/use-cases/create-student-score/create-student-score.use-case.js'
import { UpdateStudentScoreUseCase } from '../../application/use-cases/update-student-score/update-student-score.use-case.js'
import { DeleteStudentScoreUseCase } from '../../application/use-cases/delete-student-score/delete-student-score.use-case.js'
import { GetStudentScoreRosterUseCase } from '../../application/use-cases/get-student-score-roster/get-student-score-roster.use-case.js'
import { BulkUpsertStudentScoresUseCase } from '../../application/use-cases/bulk-upsert-student-scores/bulk-upsert-student-scores.use-case.js'
import { GradeAssignedStudentScoresUseCase } from '../../application/use-cases/grade-assigned-student-scores/grade-assigned-student-scores.use-case.js'
import { StudentScoreController } from './student-score.controller.js'

const scoreRow = {
  id: 'ss-1',
  enrollmentId: 'e1',
  assessmentItemId: 'a1',
  score: 85,
  note: null,
  correctedById: null,
  correctedAt: null,
  createdAt: new Date('2025-01-01T00:00:00.000Z'),
  updatedAt: new Date('2025-01-02T00:00:00.000Z'),
  deletedAt: null,
}

const scoreResponse = {
  id: 'ss-1',
  enrollmentId: 'e1',
  assessmentItemId: 'a1',
  score: 85,
  note: null,
  correctedById: null,
  correctedAt: null,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-02T00:00:00.000Z',
}

describe('StudentScoreController', () => {
  let controller: StudentScoreController
  const mockGetAll = { execute: vi.fn() }
  const mockGetById = { execute: vi.fn() }
  const mockCreate = { execute: vi.fn() }
  const mockUpdate = { execute: vi.fn() }
  const mockDelete = { execute: vi.fn() }
  const mockRoster = { execute: vi.fn() }
  const mockBulkUpsert = { execute: vi.fn() }
  const mockGradeAssigned = { execute: vi.fn() }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StudentScoreController],
      providers: [
        { provide: GetStudentScoresUseCase, useValue: mockGetAll },
        {
          provide: GetMyStudentScoresUseCase,
          useValue: { execute: vi.fn() },
        },
        { provide: GetStudentScoreByIdUseCase, useValue: mockGetById },
        { provide: CreateStudentScoreUseCase, useValue: mockCreate },
        { provide: UpdateStudentScoreUseCase, useValue: mockUpdate },
        { provide: DeleteStudentScoreUseCase, useValue: mockDelete },
        { provide: GetStudentScoreRosterUseCase, useValue: mockRoster },
        { provide: BulkUpsertStudentScoresUseCase, useValue: mockBulkUpsert },
        {
          provide: GradeAssignedStudentScoresUseCase,
          useValue: mockGradeAssigned,
        },
      ],
    }).compile()
    controller = module.get<StudentScoreController>(StudentScoreController)
    vi.clearAllMocks()
  })

  it('should be defined', () => {
    expect(controller).toBeDefined()
  })

  describe('findAll', () => {
    it('should delegate', async () => {
      mockGetAll.execute.mockResolvedValue({ data: [] })
      const result = await controller.findAll({ page: 1, limit: 10 })
      expect(mockGetAll.execute).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
      })
      expect(result).toEqual({ data: [] })
    })
  })

  describe('findOne', () => {
    it('should delegate', async () => {
      mockGetById.execute.mockResolvedValue(scoreRow)
      const result = await controller.findOne('ss-1')
      expect(mockGetById.execute).toHaveBeenCalledWith('ss-1')
      expect(result).toEqual(scoreResponse)
    })
  })

  describe('create', () => {
    it('should delegate', async () => {
      const dto: CreateStudentScoreDto = {
        enrollmentId: 'e1',
        assessmentItemId: 'a1',
        score: 85,
      }
      mockCreate.execute.mockResolvedValue(scoreRow)
      await expect(controller.create(dto)).resolves.toEqual(scoreResponse)
      expect(mockCreate.execute).toHaveBeenCalledWith(dto)
    })
  })

  describe('update', () => {
    it('should delegate', async () => {
      const dto: UpdateStudentScoreDto = { score: 90 }
      mockUpdate.execute.mockResolvedValue(scoreRow)
      await expect(controller.update('ss-1', dto)).resolves.toEqual(
        scoreResponse,
      )
      expect(mockUpdate.execute).toHaveBeenCalledWith('ss-1', dto)
    })
  })

  describe('remove', () => {
    it('should delegate', async () => {
      mockDelete.execute.mockResolvedValue(undefined)
      await controller.remove('ss-1')
      expect(mockDelete.execute).toHaveBeenCalledWith('ss-1')
    })
  })

  describe('getRoster', () => {
    it('should delegate the assessment item id', async () => {
      const query: StudentScoreRosterQueryDto = { assessmentItemId: 'ai-1' }
      mockRoster.execute.mockResolvedValue({ assessmentItem: {}, items: [] })
      const result = await controller.getRoster(query)
      expect(mockRoster.execute).toHaveBeenCalledWith('ai-1')
      expect(result).toEqual({ assessmentItem: {}, items: [] })
    })
  })

  describe('bulkUpsert', () => {
    it('should delegate', async () => {
      const dto: BulkUpsertStudentScoreDto = {
        assessmentItemId: 'ai-1',
        records: [{ enrollmentId: 'e1', score: 85 }],
      }
      mockBulkUpsert.execute.mockResolvedValue({ saved: 1 })
      const result = await controller.bulkUpsert(dto, { id: 'u1' } as never)
      expect(mockBulkUpsert.execute).toHaveBeenCalledWith({
        ...dto,
        adjustedById: 'u1',
      })
      expect(result).toEqual({ saved: 1 })
    })
  })
})
