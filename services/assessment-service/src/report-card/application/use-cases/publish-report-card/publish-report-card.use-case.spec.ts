import { NotFoundException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { IReportCardRepository } from '../../../domain/repositories/report-card.repository.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { FreezeRaporSnapshotsUseCase } from '../../../../rapor-format/application/use-cases/freeze-rapor-snapshots.use-case.js'
import { GenerateReportCardUseCase } from '../generate-report-card/generate-report-card.use-case.js'
import { PublishReportCardUseCase } from './publish-report-card.use-case.js'

describe('PublishReportCardUseCase', () => {
  let useCase: PublishReportCardUseCase

  const mockRepo = { findById: vi.fn(), update: vi.fn() }
  const mockGenerate = { execute: vi.fn() }
  const mockEnrollments = { findSummary: vi.fn() }
  const mockFreeze = { execute: vi.fn(), clear: vi.fn() }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublishReportCardUseCase,
        { provide: IReportCardRepository, useValue: mockRepo },
        { provide: GenerateReportCardUseCase, useValue: mockGenerate },
        { provide: IEnrollmentLookupPort, useValue: mockEnrollments },
        { provide: FreezeRaporSnapshotsUseCase, useValue: mockFreeze },
      ],
    }).compile()

    useCase = module.get<PublishReportCardUseCase>(PublishReportCardUseCase)
    vi.clearAllMocks()
  })

  it('should be defined', () => {
    expect(useCase).toBeDefined()
  })

  describe('execute', () => {
    it('recalculates and freezes the rapor before publishing an enrollment card', async () => {
      mockRepo.findById.mockResolvedValue({
        id: 'rap-1',
        enrollmentId: 'enr-1',
        isPublished: false,
        totalAverage: null,
      })
      mockGenerate.execute.mockResolvedValue({
        id: 'rap-1',
        enrollmentId: 'enr-1',
        isPublished: false,
        totalAverage: 82,
      })
      mockEnrollments.findSummary.mockResolvedValue({
        classroomId: 'cls-1',
        semesterId: 'sem-1',
      })
      mockRepo.update.mockResolvedValue({ id: 'rap-1', isPublished: true })

      await useCase.execute('rap-1')

      expect(mockGenerate.execute).toHaveBeenCalledWith({
        enrollmentId: 'enr-1',
      })
      expect(mockFreeze.execute).toHaveBeenCalledWith('cls-1', 'sem-1', [
        'enr-1',
      ])
      expect(mockRepo.update).toHaveBeenCalledWith('rap-1', {
        isPublished: true,
      })
    })

    it('clears the frozen rapor when unpublishing', async () => {
      mockRepo.findById.mockResolvedValue({
        id: 'rap-1',
        enrollmentId: 'enr-1',
        isPublished: true,
        totalAverage: 82,
      })
      mockRepo.update.mockResolvedValue({ id: 'rap-1', isPublished: false })

      await useCase.execute('rap-1')

      expect(mockGenerate.execute).not.toHaveBeenCalled()
      expect(mockFreeze.clear).toHaveBeenCalledWith('enr-1')
    })

    it('should toggle publish from false to true', async () => {
      mockRepo.findById.mockResolvedValue({
        id: 'rap-1',
        isPublished: false,
        totalAverage: 85,
      })
      mockRepo.update.mockResolvedValue({
        id: 'rap-1',
        isPublished: true,
        totalAverage: 85,
      })

      const result = await useCase.execute('rap-1')

      expect(mockRepo.update).toHaveBeenCalledWith('rap-1', {
        isPublished: true,
      })
      expect(result.isPublished).toBe(true)
    })

    it('should throw BadRequestException when totalAverage is null', async () => {
      mockRepo.findById.mockResolvedValue({
        id: 'rap-1',
        isPublished: false,
        totalAverage: null,
      })

      await expect(useCase.execute('rap-1')).rejects.toThrow()
      expect(mockRepo.update).not.toHaveBeenCalled()
    })

    it('should toggle publish from true to false', async () => {
      mockRepo.findById.mockResolvedValue({
        id: 'rap-1',
        isPublished: true,
        totalAverage: 85,
      })
      mockRepo.update.mockResolvedValue({
        id: 'rap-1',
        isPublished: false,
        totalAverage: 85,
      })

      const result = await useCase.execute('rap-1')

      expect(mockRepo.update).toHaveBeenCalledWith('rap-1', {
        isPublished: false,
      })
      expect(result.isPublished).toBe(false)
    })

    it('should throw NotFoundException when not found', async () => {
      mockRepo.findById.mockResolvedValue(null)

      await expect(useCase.execute('rap-missing')).rejects.toThrow(
        NotFoundException,
      )
      expect(mockRepo.update).not.toHaveBeenCalled()
    })
  })
})
