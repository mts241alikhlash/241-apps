import { Test, TestingModule } from '@nestjs/testing'
import { BulkCreateStudentEnrollmentDto } from './dto/request/bulk-create-student-enrollment.dto.js'
import { CreateStudentEnrollmentDto } from './dto/request/create-student-enrollment.dto.js'
import { StudentEnrollmentQueryDto } from './dto/request/student-enrollment-query.dto.js'
import { UpdateStudentEnrollmentDto } from './dto/request/update-student-enrollment.dto.js'
import { TransferStudentDto } from './dto/request/transfer-student.dto.js'
import { DropStudentDto } from './dto/request/drop-student.dto.js'
import { BulkCreateStudentEnrollmentUseCase } from '../../application/use-cases/bulk-create-student-enrollment/bulk-create-student-enrollment.use-case.js'
import { BulkTransferStudentUseCase } from '../../application/use-cases/bulk-transfer-student/bulk-transfer-student.use-case.js'
import { CreateStudentEnrollmentUseCase } from '../../application/use-cases/create-student-enrollment/create-student-enrollment.use-case.js'
import { DeleteStudentEnrollmentUseCase } from '../../application/use-cases/delete-student-enrollment/delete-student-enrollment.use-case.js'
import { DropStudentUseCase } from '../../application/use-cases/drop-student/drop-student.use-case.js'
import { GetStudentEnrollmentByIdUseCase } from '../../application/use-cases/get-student-enrollment-by-id/get-student-enrollment-by-id.use-case.js'
import { GetStudentEnrollmentsUseCase } from '../../application/use-cases/get-student-enrollments/get-student-enrollments.use-case.js'
import { TransferStudentUseCase } from '../../application/use-cases/transfer-student/transfer-student.use-case.js'
import { UpdateStudentEnrollmentUseCase } from '../../application/use-cases/update-student-enrollment/update-student-enrollment.use-case.js'
import { EnrollmentController } from './enrollment.controller.js'

const enrollment = {
  id: 'se-1',
  studentId: 'stu-1',
  classroomId: 'cls-1',
  semesterId: 'sem-1',
  enrolledAt: new Date('2026-07-15T00:00:00.000Z'),
}

const enrollmentResponse = {
  ...enrollment,
  enrolledAt: '2026-07-15T00:00:00.000Z',
}

describe('EnrollmentController', () => {
  let controller: EnrollmentController

  const mockGetAll = { execute: vi.fn() }
  const mockGetById = { execute: vi.fn() }
  const mockCreate = { execute: vi.fn() }
  const mockBulkCreate = { execute: vi.fn() }
  const mockUpdate = { execute: vi.fn() }
  const mockDelete = { execute: vi.fn() }
  const mockTransfer = { execute: vi.fn() }
  const mockBulkTransfer = { execute: vi.fn() }
  const mockDrop = { execute: vi.fn() }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnrollmentController],
      providers: [
        { provide: GetStudentEnrollmentsUseCase, useValue: mockGetAll },
        { provide: GetStudentEnrollmentByIdUseCase, useValue: mockGetById },
        { provide: CreateStudentEnrollmentUseCase, useValue: mockCreate },
        {
          provide: BulkCreateStudentEnrollmentUseCase,
          useValue: mockBulkCreate,
        },
        { provide: UpdateStudentEnrollmentUseCase, useValue: mockUpdate },
        { provide: DeleteStudentEnrollmentUseCase, useValue: mockDelete },
        { provide: TransferStudentUseCase, useValue: mockTransfer },
        { provide: BulkTransferStudentUseCase, useValue: mockBulkTransfer },
        { provide: DropStudentUseCase, useValue: mockDrop },
      ],
    }).compile()

    controller = module.get<EnrollmentController>(EnrollmentController)
    vi.clearAllMocks()
  })

  it('should be defined', () => {
    expect(controller).toBeDefined()
  })

  describe('findAll', () => {
    it('should delegate to GetStudentEnrollmentsUseCase', async () => {
      const query: StudentEnrollmentQueryDto = { page: 1, limit: 10 }
      mockGetAll.execute.mockResolvedValue({ data: [] })
      const result = await controller.findAll(query)
      expect(mockGetAll.execute).toHaveBeenCalledWith(query)
      expect(result).toEqual({ data: [] })
    })

    it('returns the student NIS on each row', async () => {
      mockGetAll.execute.mockResolvedValue({
        data: [
          {
            ...enrollment,
            student: { id: 'stu-1', userId: 'usr-1', nis: '252600115' },
          },
        ],
      })
      const result = await controller.findAll({ page: 1, limit: 10 })
      expect(result.data[0].student?.nis).toBe('252600115')
    })
  })

  describe('findOne', () => {
    it('should delegate to GetStudentEnrollmentByIdUseCase', async () => {
      mockGetById.execute.mockResolvedValue(enrollment)
      const result = await controller.findOne('se-1')
      expect(mockGetById.execute).toHaveBeenCalledWith('se-1')
      expect(result).toEqual(enrollmentResponse)
    })
  })

  describe('create', () => {
    it('should delegate to CreateStudentEnrollmentUseCase', async () => {
      const dto: CreateStudentEnrollmentDto = {
        studentId: 'stu-1',
        classroomId: 'cls-1',
        semesterId: 'sem-1',
      }
      mockCreate.execute.mockResolvedValue(enrollment)
      await expect(controller.create(dto)).resolves.toEqual(enrollmentResponse)
      expect(mockCreate.execute).toHaveBeenCalledWith(dto)
    })
  })

  describe('bulkCreate', () => {
    it('should delegate to BulkCreateStudentEnrollmentUseCase', async () => {
      const dto: BulkCreateStudentEnrollmentDto = {
        enrollments: [
          {
            studentId: 'stu-1',
            classroomId: 'cls-1',
            semesterId: 'sem-1',
          },
        ],
      }
      const summary = { created: 1, skipped: 0, errors: [] }
      mockBulkCreate.execute.mockResolvedValue(summary)
      await expect(controller.bulkCreate(dto)).resolves.toEqual(summary)
      expect(mockBulkCreate.execute).toHaveBeenCalledWith(dto)
    })
  })

  describe('update', () => {
    it('should delegate to UpdateStudentEnrollmentUseCase', async () => {
      const dto: UpdateStudentEnrollmentDto = { classroomId: 'cls-2' }
      mockUpdate.execute.mockResolvedValue(enrollment)
      await expect(controller.update('se-1', dto)).resolves.toEqual(
        enrollmentResponse,
      )
      expect(mockUpdate.execute).toHaveBeenCalledWith('se-1', dto)
    })
  })

  describe('transfer', () => {
    it('should delegate to TransferStudentUseCase', async () => {
      const dto: TransferStudentDto = { targetClassroomId: 'cls-new' }
      mockTransfer.execute.mockResolvedValue(enrollment)
      await expect(controller.transfer('se-1', dto)).resolves.toEqual(
        enrollmentResponse,
      )
      expect(mockTransfer.execute).toHaveBeenCalledWith('se-1', dto)
    })
  })

  describe('drop', () => {
    it('should delegate to DropStudentUseCase', async () => {
      const dto: DropStudentDto = { note: 'Dropped out' }
      mockDrop.execute.mockResolvedValue(enrollment)
      await expect(controller.drop('se-1', dto)).resolves.toEqual(
        enrollmentResponse,
      )
      expect(mockDrop.execute).toHaveBeenCalledWith('se-1', dto)
    })
  })

  describe('remove', () => {
    it('should delegate to DeleteStudentEnrollmentUseCase', async () => {
      mockDelete.execute.mockResolvedValue(undefined)
      await controller.remove('se-1')
      expect(mockDelete.execute).toHaveBeenCalledWith('se-1')
    })
  })
})
