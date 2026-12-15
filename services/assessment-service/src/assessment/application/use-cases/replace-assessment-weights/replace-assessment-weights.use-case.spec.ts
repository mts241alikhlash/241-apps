import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { IAssessmentWeightRepository } from '../../../domain/repositories/assessment-weight.repository.js'
import { IGradingScopeReadPort } from '../../../domain/repositories/grading-scope-read.port.js'
import { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ClassroomLockService } from '../../../../shared/classroom-lock/classroom-lock.service.js'
import type { ReplaceAssessmentWeightsInput } from './replace-assessment-weights.input.js'
import { ReplaceAssessmentWeightsUseCase } from './replace-assessment-weights.use-case.js'

describe('ReplaceAssessmentWeightsUseCase', () => {
  let run: (
    input: ReplaceAssessmentWeightsInput,
  ) => ReturnType<ReplaceAssessmentWeightsUseCase['execute']>

  const mockWeightRepository = {
    findByTeachingAssignment: vi.fn(),
    replaceForTeachingAssignment: vi.fn(),
  }
  const mockTeachingAssignmentRepository = {
    teachingAssignmentExists: vi.fn(),
  }
  const mockEmployeeIdentity = {
    findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
  }
  const mockGradingScope = {
    teachesTeachingAssignment: vi.fn().mockResolvedValue(true),
  }

  function input(
    weights: { type: string; weight: number }[],
  ): ReplaceAssessmentWeightsInput {
    return {
      teachingAssignmentId: 'ta-1',
      weights,
    } as ReplaceAssessmentWeightsInput
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReplaceAssessmentWeightsUseCase,
        {
          provide: IAssessmentWeightRepository,
          useValue: mockWeightRepository,
        },
        {
          provide: IAcademicLookupPort,
          useValue: mockTeachingAssignmentRepository,
        },
        { provide: IEmployeeIdentityReadPort, useValue: mockEmployeeIdentity },
        { provide: IGradingScopeReadPort, useValue: mockGradingScope },
        {
          provide: ClassroomLockService,
          useValue: {
            ensureAssignmentUnlocked: vi.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile()

    const real = module.get(ReplaceAssessmentWeightsUseCase)
    run = (weightsInput) =>
      real.execute(weightsInput, { userId: 'user-1', manageAll: false })
    vi.clearAllMocks()

    mockTeachingAssignmentRepository.teachingAssignmentExists.mockResolvedValue(
      true,
    )
    mockWeightRepository.replaceForTeachingAssignment.mockImplementation(
      (input: { weights: unknown }) => Promise.resolve(input.weights),
    )
  })

  it('refuses to change weights of a teaching assignment the caller does not teach', async () => {
    mockGradingScope.teachesTeachingAssignment.mockResolvedValueOnce(false)

    await expect(run(input([{ type: 'DAILY', weight: 100 }]))).rejects.toThrow(
      ForbiddenException,
    )
    expect(
      mockWeightRepository.replaceForTeachingAssignment,
    ).not.toHaveBeenCalled()
  })

  it('stores a set that totals 100', async () => {
    await run(
      input([
        { type: 'DAILY', weight: 40 },
        { type: 'MIDTERM', weight: 30 },
        { type: 'FINAL', weight: 30 },
      ]),
    )

    expect(
      mockWeightRepository.replaceForTeachingAssignment,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ teachingAssignmentId: 'ta-1' }),
    )
  })

  it.each([[99], [101], [0]])('rejects a set totalling %s', async (midterm) => {
    await expect(
      run(
        input([
          { type: 'DAILY', weight: 0 },
          { type: 'MIDTERM', weight: midterm },
        ]),
      ),
    ).rejects.toThrow(BadRequestException)
    expect(
      mockWeightRepository.replaceForTeachingAssignment,
    ).not.toHaveBeenCalled()
  })

  it('accepts a total that rounds to 100 across thirds', async () => {
    await expect(
      run(
        input([
          { type: 'DAILY', weight: 33.33 },
          { type: 'MIDTERM', weight: 33.33 },
          { type: 'FINAL', weight: 33.34 },
        ]),
      ),
    ).resolves.toBeDefined()
  })

  it('rejects the same type listed twice', async () => {
    await expect(
      run(
        input([
          { type: 'DAILY', weight: 50 },
          { type: 'DAILY', weight: 50 },
        ]),
      ),
    ).rejects.toThrow(BadRequestException)
  })

  it('keeps a type weighted 0, so Sumatif leaves that type out on purpose', async () => {
    await run(
      input([
        { type: 'DAILY', weight: 100 },
        { type: 'PRACTICAL', weight: 0 },
      ]),
    )

    const { weights } =
      mockWeightRepository.replaceForTeachingAssignment.mock.calls[0][0]
    expect(weights).toEqual([
      { type: 'DAILY', weight: 100 },
      { type: 'PRACTICAL', weight: 0 },
    ])
  })

  it('rejects an unknown teaching assignment', async () => {
    mockTeachingAssignmentRepository.teachingAssignmentExists.mockResolvedValue(
      false,
    )

    await expect(run(input([{ type: 'DAILY', weight: 100 }]))).rejects.toThrow(
      NotFoundException,
    )
  })
})
