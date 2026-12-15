import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import type { IScoreSubmissionRepository } from '../../../../assessment/domain/repositories/score-submission.repository.js'
import { SubmitScoresUseCase } from './submit-scores.use-case.js'

const live = (
  enrollmentId: string,
  teachingAssignmentId: string,
  score: number,
) => ({
  id: `${enrollmentId}-${teachingAssignmentId}`,
  enrollmentId,
  assessmentItemId: `item-${teachingAssignmentId}`,
  score,
  originalScore: score,
  adjusted: false,
  note: null,
  assessmentItem: {
    id: `item-${teachingAssignmentId}`,
    name: 'ASAS',
    type: 'FINAL',
    weight: 1,
    maxScore: 100,
    isFinalOverride: false,
    material: null,
    teachingAssignment: {
      id: teachingAssignmentId,
      subject: { id: 's', name: 'S', code: null },
      classroom: { gradeId: 'g', academicYearId: 'y' },
      assessmentWeights: [{ type: 'FINAL', weight: 40 }],
    },
  },
})

function build(
  options: {
    teaches?: boolean
    assignment?: string | null
    enrollments?: { id: string }[]
    previous?: unknown
  } = {},
) {
  const submissions = {
    latestFor: vi
      .fn()
      .mockResolvedValue(
        new Map(options.previous ? [['ta-1', options.previous]] : []),
      ),
    create: vi.fn().mockImplementation((input) =>
      Promise.resolve({
        ...input,
        id: 'sub-1',
        submittedAt: new Date('2026-12-06T03:20:00Z'),
      }),
    ),
  }
  const scores = {
    findLiveForReportCard: vi
      .fn()
      .mockImplementation((enrollmentId: string) =>
        Promise.resolve([
          live(enrollmentId, 'ta-1', enrollmentId === 'e1' ? 70 : 90),
          live(enrollmentId, 'ta-other', 50),
        ]),
      ),
  }
  const useCase = new SubmitScoresUseCase(
    {
      findActiveSemester: vi.fn().mockResolvedValue({ id: 'sem-1' }),
      findSemester: vi.fn().mockResolvedValue({ id: 'sem-1' }),
      findTeachingAssignmentId: vi
        .fn()
        .mockResolvedValue(
          options.assignment === undefined ? 'ta-1' : options.assignment,
        ),
      listTeachingAssignmentsByEmployee: vi
        .fn()
        .mockResolvedValue(options.teaches === false ? [] : [{ id: 'ta-1' }]),
    } as unknown as IAcademicLookupPort,
    {
      findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
    } as unknown as IEmployeeIdentityReadPort,
    {
      listByClassroom: vi
        .fn()
        .mockResolvedValue(options.enrollments ?? [{ id: 'e1' }, { id: 'e2' }]),
    } as unknown as IEnrollmentLookupPort,
    scores as unknown as IStudentScoreRepository,
    submissions as unknown as IScoreSubmissionRepository,
    {
      ensureEnrollmentsUnlocked: vi.fn().mockResolvedValue(undefined),
    } as never,
  )
  return { useCase, submissions }
}

const teacher = { id: 'u1', permissions: ['student-scores.update'] }
const input = { classroomId: 'c1', subjectId: 's1', semesterId: 'sem-1' }

describe('SubmitScoresUseCase', () => {
  it('stores the live rows of every enrollment in the class with the weights', async () => {
    const { useCase, submissions } = build()

    const result = await useCase.execute(teacher, input)

    expect(submissions.create).toHaveBeenCalledTimes(1)
    const saved = submissions.create.mock.calls[0][0]
    expect(saved).toMatchObject({
      teachingAssignmentId: 'ta-1',
      submittedById: 'u1',
      weights: [{ type: 'FINAL', weight: 40 }],
    })
    expect(
      saved.rows.map((row: { enrollmentId: string; score: number }) => [
        row.enrollmentId,
        row.score,
      ]),
    ).toEqual([
      ['e1', 70],
      ['e2', 90],
    ])
    expect(result.submittedAt).toEqual(new Date('2026-12-06T03:20:00Z'))
  })

  it('refuses a caller who does not teach the subject', async () => {
    const { useCase, submissions } = build({ teaches: false })

    await expect(useCase.execute(teacher, input)).rejects.toThrow(
      new ForbiddenException(
        'Hanya guru pengampu mapel ini di kelas ini yang dapat mengirim nilai',
      ),
    )
    expect(submissions.create).not.toHaveBeenCalled()
  })

  it('lets student-scores.manage send any subject', async () => {
    const { useCase, submissions } = build({ teaches: false })

    await useCase.execute(
      { id: 'admin', permissions: ['student-scores.manage'] },
      input,
    )

    expect(submissions.create).toHaveBeenCalledTimes(1)
  })

  it('404s when the subject has no teacher in the class', async () => {
    const { useCase } = build({ assignment: null })

    await expect(useCase.execute(teacher, input)).rejects.toThrow(
      new NotFoundException('Belum ada pengampu mapel ini di kelas tersebut'),
    )
  })

  it('keeps the sent rows of students no longer active in the class', async () => {
    const gone = {
      enrollmentId: 'e9',
      assessmentItemId: 'item-ta-1',
      score: 65,
      originalScore: 65,
      adjusted: false,
      note: null,
      item: {
        name: 'ASAS',
        type: 'FINAL',
        weight: 1,
        maxScore: 100,
        isFinalOverride: false,
        material: null,
      },
    }
    const { useCase, submissions } = build({
      previous: {
        id: 'sub-0',
        teachingAssignmentId: 'ta-1',
        submittedById: 'u1',
        submittedAt: new Date('2026-12-01T00:00:00Z'),
        weights: [],
        rows: [{ ...gone, enrollmentId: 'e1', score: 10 }, gone],
      },
    })

    await useCase.execute(teacher, input)

    const saved = submissions.create.mock.calls[0][0]
    expect(
      saved.rows.map((row: { enrollmentId: string; score: number }) => [
        row.enrollmentId,
        row.score,
      ]),
    ).toEqual([
      ['e1', 70],
      ['e2', 90],
      ['e9', 65],
    ])
  })

  it('refuses to send a class with no active students', async () => {
    const { useCase, submissions } = build({ enrollments: [] })

    await expect(useCase.execute(teacher, input)).rejects.toThrow(
      new BadRequestException('Belum ada siswa aktif di kelas ini'),
    )
    expect(submissions.create).not.toHaveBeenCalled()
  })
})
