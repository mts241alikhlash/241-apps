import { ForbiddenException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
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
  assessmentItemId: 'item',
  score: value,
  assessmentItem: {
    id: 'item',
    name: 'item',
    type,
    weight: 1,
    maxScore: 100,
    teachingAssignment: {
      id: `ta-${subjectId}`,
      passingScore: 75,
      subject: { id: subjectId, name: subjectId.toUpperCase(), code: null },
      classroom: { gradeId: 'g7', academicYearId: 'ay' },
      assessmentWeights: weights,
      assessedTypes,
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
    {
      findAllForReportCard: vi.fn().mockResolvedValue(
        [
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
        }),
      ),
    } as unknown as IStudentScoreRepository,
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
      daily: 80,
      final: 60,
      midterm: null,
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
      daily: 80,
      final: null,
      score: 48,
      missingTypes: ['FINAL'],
    })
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
})
