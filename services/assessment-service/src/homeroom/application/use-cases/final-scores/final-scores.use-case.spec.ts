import { ForbiddenException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import type { IScoreSubmissionRepository } from '../../../../assessment/domain/repositories/score-submission.repository.js'
import type { IProfileLookupPort } from '../../../../platform/profile-lookup/profile-lookup.port.js'
import { toSubmittedRows } from '../../../../assessment/infrastructure/persistence/prisma/submission-rows.js'
import { FinalScoresUseCase } from './final-scores.use-case.js'

const score = (
  subjectId: string,
  type: string,
  value: number,
  weights: { type: string; weight: number }[] = [],
  assessedTypes: string[] = [],
) => ({
  id: `${subjectId}-${type}-${value}`,
  enrollmentId: 'enr-1',
  assessmentItemId: `${subjectId}-${type}`,
  score: value,
  assessmentItem: {
    id: `${subjectId}-${type}`,
    name: `${subjectId}-${type}`,
    type,
    weight: 1,
    maxScore: 100,
    teachingAssignment: {
      id: `ta-${subjectId}`,
      passingScore: 75,
      subject: { id: subjectId, name: subjectId.toUpperCase(), code: null },
      classroom: { gradeId: 'g7', academicYearId: 'ay' },
      assessmentWeights: weights,
      assessedItems: assessedTypes.map((assessed) => ({
        id: `${subjectId}-${assessed}`,
        name: `${subjectId}-${assessed}`,
        type: assessed,
        maxScore: 100,
      })),
    },
  },
})

function build(options: {
  permissions?: string[]
  supervises?: boolean
  teaches?: string[]
  defaultPassingScore?: number
  passingScore?: number | null
  curriculum?: { subjectId: string; passingScore: number }[]
  extraScores?: ReturnType<typeof score>[]
  submitted?: ReturnType<typeof score>[]
  submissions?: Map<string, unknown>
}) {
  const academic = {
    findPassingScores: vi.fn().mockResolvedValue(
      (options.curriculum ?? []).map((row) => ({
        ...row,
        gradeId: 'g7',
        academicYearId: 'ay',
      })),
    ),
    findSetting: vi
      .fn()
      .mockResolvedValue(
        options.defaultPassingScore === undefined
          ? null
          : { defaultPassingScore: options.defaultPassingScore },
      ),
    findActiveSemester: vi
      .fn()
      .mockResolvedValue({ id: 'sem-1', academicYearId: 'ay', typeName: null }),
    supervisesClassroom: vi.fn().mockResolvedValue(options.supervises ?? false),
    listTeachingAssignmentsByClassroom: vi.fn().mockResolvedValue([]),
    listTeachingAssignmentsByEmployee: vi.fn().mockResolvedValue(
      (options.teaches ?? []).map((subjectId) => ({
        classroomId: 'cls-1',
        subjectId,
        subjectName: subjectId.toUpperCase(),
        subjectCode: null,
        classroomGradeId: 'g7',
        classroomAcademicYearId: 'ay',
        passingScore:
          options.passingScore === undefined ? 75 : options.passingScore,
      })),
    ),
  }
  const useCase = new FinalScoresUseCase(
    academic as unknown as IAcademicLookupPort,
    {
      findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
    } as unknown as IEmployeeIdentityReadPort,
    {
      listByClassroom: vi
        .fn()
        .mockResolvedValue([
          { id: 'enr-1', studentName: 'Ali', studentNis: '1' },
        ]),
    } as unknown as IEnrollmentLookupPort,
    (() => {
      const live = [
        score('mtk', 'DAILY', 80, [
          { type: 'DAILY', weight: 1 },
          { type: 'FINAL', weight: 3 },
        ]),
        score('mtk', 'FINAL', 60),
        score('ipa', 'FINAL', 90),
        ...(options.extraScores ?? []),
      ].map((row) => {
        if (options.passingScore !== null) return row
        const { teachingAssignment } = row.assessmentItem
        return {
          ...row,
          assessmentItem: {
            ...row.assessmentItem,
            teachingAssignment: { ...teachingAssignment, passingScore: null },
          },
        }
      })
      return {
        findLiveForReportCard: vi.fn().mockResolvedValue(live),
        findAllForReportCard: vi
          .fn()
          .mockResolvedValue(options.submitted ?? live),
      }
    })() as unknown as IStudentScoreRepository,
    {
      latestFor: vi.fn().mockResolvedValue(options.submissions ?? new Map()),
    } as unknown as IScoreSubmissionRepository,
    {
      findByUserIds: vi
        .fn()
        .mockResolvedValue([{ userId: 'u9', name: 'Bu Guru' }]),
    } as unknown as IProfileLookupPort,
    { areEnrollmentsLocked: vi.fn().mockResolvedValue(false) } as never,
  )
  return useCase
}

const caller = (permissions: string[] = []) => ({ id: 'user-1', permissions })

describe('FinalScoresUseCase', () => {
  it('weighs the components into the final score of each subject', async () => {
    const useCase = build({ permissions: ['student-scores.manage'] })

    const result = await useCase.forClassroom(
      caller(['student-scores.manage']),
      'cls-1',
    )

    const mtk = result.subjects.find((s) => s.subjectId === 'mtk')
    expect(mtk?.students[0]).toMatchObject({
      sumatif: 80,
      sas: 60,
      score: 65,
      predicate: 'D',
      isComplete: false,
    })
    expect(result.subjects.map((s) => s.subjectId)).toEqual(['ipa', 'mtk'])
  })

  it('counts a component the class sat but the student missed as zero', async () => {
    const useCase = build({
      extraScores: [
        score(
          'ski',
          'DAILY',
          80,
          [
            { type: 'DAILY', weight: 60 },
            { type: 'FINAL', weight: 40 },
          ],
          ['DAILY', 'FINAL'],
        ),
      ],
    })

    const result = await useCase.forClassroom(
      caller(['student-scores.manage']),
      'cls-1',
    )

    const ski = result.subjects.find((s) => s.subjectId === 'ski')
    expect(ski?.students[0]).toMatchObject({
      sumatif: 80,
      sas: 0,
      score: 48,
    })
    expect(ski?.students[0]?.items).toContainEqual(
      expect.objectContaining({ type: 'FINAL', score: null, value: 0 }),
    )
  })

  it('shows a subject teacher only the subjects they teach in the class', async () => {
    const useCase = build({ teaches: ['ipa'] })

    const result = await useCase.forClassroom(caller(), 'cls-1')

    expect(result.subjects.map((s) => s.subjectId)).toEqual(['ipa'])
  })

  it('judges a taught subject with no score yet against its curriculum passing score', async () => {
    const useCase = build({
      teaches: ['thf'],
      passingScore: null,
      curriculum: [{ subjectId: 'thf', passingScore: 80 }],
    })

    const result = await useCase.forClassroom(caller(), 'cls-1')

    expect(result.subjects).toEqual([
      expect.objectContaining({ subjectId: 'thf', passingScore: 80 }),
    ])
  })

  it('shows the homeroom teacher every subject of the class', async () => {
    const useCase = build({ supervises: true })

    const result = await useCase.forClassroom(caller(), 'cls-1')

    expect(result.subjects.map((s) => s.subjectId)).toEqual(['ipa', 'mtk'])
  })

  it('refuses a teacher with no link to the class', async () => {
    const useCase = build({})

    await expect(useCase.forClassroom(caller(), 'cls-1')).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('takes the passing score from the academic setting, else 70', async () => {
    const set = build({
      teaches: ['mtk'],
      passingScore: null,
      defaultPassingScore: 65,
      supervises: true,
    })
    const unset = build({
      teaches: ['mtk'],
      passingScore: null,
      supervises: true,
    })

    const passingOf = async (useCase: typeof set) =>
      (await useCase.forClassroom(caller(), 'cls-1')).subjects.find(
        (subject) => subject.subjectId === 'mtk',
      )?.passingScore

    await expect(passingOf(set)).resolves.toBe(65)
    await expect(passingOf(unset)).resolves.toBe(70)
  })

  describe('sending scores to the homeroom teacher', () => {
    const mtkWeights = [
      { type: 'DAILY', weight: 1 },
      { type: 'FINAL', weight: 3 },
    ]
    const liveMtk = () => [
      score('mtk', 'DAILY', 80, mtkWeights),
      score('mtk', 'FINAL', 60),
    ]
    const submission = (rows: ReturnType<typeof score>[]) => ({
      id: 'sub-1',
      teachingAssignmentId: 'ta-mtk',
      submittedById: 'u9',
      submittedAt: new Date('2026-12-05T03:20:00Z'),
      weights: mtkWeights,
      rows: toSubmittedRows(rows as never),
    })
    const homeroom = ['student-scores.read']

    const teacher = ['student-scores.read', 'student-scores.update']
    const operator = ['student-scores.manage', 'student-scores.update']

    it('shows the subject teacher the live draft and when it was sent', async () => {
      const useCase = build({
        teaches: ['mtk'],
        submitted: [score('mtk', 'FINAL', 50, mtkWeights)],
        submissions: new Map([
          ['ta-mtk', submission([score('mtk', 'FINAL', 50, mtkWeights)])],
        ]),
      })

      const result = await useCase.forClassroom(caller(teacher), 'cls-1')

      const mtk = result.subjects.find((s) => s.subjectId === 'mtk')
      expect(mtk?.students[0]).toMatchObject({ sumatif: 80, sas: 60 })
      expect(mtk?.submission).toEqual({
        submittedAt: new Date('2026-12-05T03:20:00Z'),
        submittedByName: 'Bu Guru',
      })
    })

    it('shows an operator the submitted copy of subjects they do not teach, like the homeroom teacher', async () => {
      const useCase = build({
        submitted: [score('mtk', 'FINAL', 50, mtkWeights)],
        submissions: new Map([
          ['ta-mtk', submission([score('mtk', 'FINAL', 50, mtkWeights)])],
        ]),
      })

      const result = await useCase.forClassroom(caller(operator), 'cls-1')

      const mtk = result.subjects.find((s) => s.subjectId === 'mtk')
      expect(mtk?.students[0]).toMatchObject({ sumatif: null, sas: 50 })
      expect(mtk?.canEditManual).toBe(false)
      expect(mtk?.hasUnsentChanges).toBe(false)
    })

    it('shows an operator the live draft of a subject they teach', async () => {
      const useCase = build({
        teaches: ['mtk'],
        submitted: [score('mtk', 'FINAL', 50, mtkWeights)],
      })

      const result = await useCase.forClassroom(caller(operator), 'cls-1')

      const mtk = result.subjects.find((s) => s.subjectId === 'mtk')
      expect(mtk?.students[0]).toMatchObject({ sumatif: 80, sas: 60 })
      expect(mtk?.canEditManual).toBe(true)
    })

    it('shows a reader the submitted copy, not later edits', async () => {
      const useCase = build({
        supervises: true,
        submitted: [score('mtk', 'FINAL', 50, mtkWeights)],
        submissions: new Map([
          ['ta-mtk', submission([score('mtk', 'FINAL', 50, mtkWeights)])],
        ]),
      })

      const result = await useCase.forClassroom(caller(homeroom), 'cls-1')

      const mtk = result.subjects.find((s) => s.subjectId === 'mtk')
      expect(mtk?.students[0]).toMatchObject({ sumatif: null, sas: 50 })
    })

    it('shows a reader an unsent subject with no scores and submission null', async () => {
      const useCase = build({ supervises: true, submitted: [] })

      const result = await useCase.forClassroom(caller(homeroom), 'cls-1')

      const ipa = result.subjects.find((s) => s.subjectId === 'ipa')
      expect(ipa?.submission).toBeNull()
      expect(ipa?.students[0]).toMatchObject({ score: null, sas: null })
    })

    it('flags unsent changes when the live rows differ from the submission', async () => {
      const useCase = build({
        teaches: ['mtk', 'ipa'],
        submissions: new Map([['ta-mtk', submission(liveMtk())]]),
      })

      const result = await useCase.forClassroom(caller(operator), 'cls-1')

      const byId = new Map(result.subjects.map((s) => [s.subjectId, s]))
      expect(byId.get('mtk')?.hasUnsentChanges).toBe(false)
      expect(byId.get('ipa')?.hasUnsentChanges).toBe(true)
    })

    it('names the teaching assignment of each subject', async () => {
      const useCase = build({ teaches: ['mtk', 'ipa'] })

      const result = await useCase.forClassroom(caller(operator), 'cls-1')

      const byId = new Map(result.subjects.map((s) => [s.subjectId, s]))
      expect(byId.get('mtk')?.teachingAssignmentId).toBe('ta-mtk')
    })

    it('ignores sent rows of students no longer listed in the class', async () => {
      const sent = submission(liveMtk())
      const useCase = build({
        teaches: ['mtk'],
        submissions: new Map([
          [
            'ta-mtk',
            {
              ...sent,
              rows: [
                ...sent.rows,
                { ...sent.rows[0], enrollmentId: 'enr-transferred' },
              ],
            },
          ],
        ]),
      })

      const result = await useCase.forClassroom(caller(teacher), 'cls-1')

      const mtk = result.subjects.find((s) => s.subjectId === 'mtk')
      expect(mtk?.hasUnsentChanges).toBe(false)
    })
  })
})
