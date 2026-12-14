import { ForbiddenException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IAttendanceRepository } from '../../../../attendance/domain/repositories/attendance.repository.js'
import type { IStudentScoreRepository } from '../../../../assessment/domain/repositories/student-score.repository.js'
import { HomeroomAccessService } from '../../services/homeroom-access.service.js'
import { GetLeggerUseCase, competitionRank } from './get-legger.use-case.js'

const caller = { id: 'user-1', permissions: ['homeroom-records.read'] }

function scoreRow(
  enrollmentId: string,
  subjectId: string,
  subjectName: string,
  score: number,
) {
  return {
    id: `${enrollmentId}-${subjectId}`,
    enrollmentId,
    assessmentItemId: `item-${subjectId}`,
    score,
    assessmentItem: {
      id: `item-${subjectId}`,
      name: 'Harian',
      type: 'DAILY' as const,
      weight: 1,
      maxScore: 100,
      teachingAssignment: {
        id: `ta-${subjectId}`,
        passingScore: null,
        subject: { id: subjectId, name: subjectName, code: null },
        classroom: { gradeId: 'g7', academicYearId: 'y1' },
        assessmentWeights: [{ type: 'DAILY' as const, weight: 100 }],
      },
    },
  }
}

const scoresByEnrollment: Record<string, ReturnType<typeof scoreRow>[]> = {
  'enr-ali': [
    scoreRow('enr-ali', 'sub-mtk', 'Matematika', 80),
    scoreRow('enr-ali', 'sub-ipa', 'IPA', 90),
  ],
  'enr-budi': [scoreRow('enr-budi', 'sub-mtk', 'Matematika', 90)],
  'enr-cici': [],
}

function build(supervises = true) {
  const academic = {
    findPassingScores: vi.fn().mockResolvedValue([]),
    listClassrooms: vi.fn().mockResolvedValue([]),
    listSubjectLayout: vi.fn().mockResolvedValue([]),
    listSubjects: vi.fn().mockResolvedValue([]),
    findSetting: vi.fn().mockResolvedValue({ defaultPassingScore: 75 }),
    findSemester: vi.fn().mockResolvedValue({
      id: 'sem-1',
      typeName: 'Ganjil',
      academicYearName: '2026/2027',
    }),
    supervisesClassroom: vi.fn().mockResolvedValue(supervises),
  } as unknown as IAcademicLookupPort
  const employees = {
    findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
  } as unknown as IEmployeeIdentityReadPort
  const enrollmentLookup = {
    listByClassroom: vi.fn().mockResolvedValue([
      { id: 'enr-ali', studentName: 'Ali', studentNis: '001' },
      { id: 'enr-budi', studentName: 'Budi', studentNis: '002' },
      { id: 'enr-cici', studentName: 'Cici', studentNis: '003' },
    ]),
  } as unknown as IEnrollmentLookupPort
  const studentScores = {
    findAllForReportCard: vi.fn((enrollmentId: string) =>
      Promise.resolve(scoresByEnrollment[enrollmentId] ?? []),
    ),
  } as unknown as IStudentScoreRepository
  const attendance = {
    getStatusCounts: vi.fn((enrollmentId: string) =>
      Promise.resolve(
        enrollmentId === 'enr-ali'
          ? { sick: 1, excused: 0, absent: 2 }
          : { sick: 0, excused: 0, absent: 0 },
      ),
    ),
  } as unknown as IAttendanceRepository

  const useCase = new GetLeggerUseCase(
    new HomeroomAccessService(employees, academic),
    academic,
    enrollmentLookup,
    studentScores,
    attendance,
  )
  return { useCase, studentScores }
}

describe('competitionRank', () => {
  it('shares a rank among ties and skips the places they take', () => {
    expect(competitionRank([90, 85, 85, 70])).toEqual([1, 2, 2, 4])
  })

  it('skips every place a larger tie takes', () => {
    expect(competitionRank([95, 95, 95, 80, 80, 60])).toEqual([
      1, 1, 1, 4, 4, 6,
    ])
  })

  it('gives no rank to a student without an average', () => {
    expect(competitionRank([80, null, 60])).toEqual([1, null, 2])
  })
})

describe('GetLeggerUseCase', () => {
  it('lists subject scores, total, average and rank per student', async () => {
    const { useCase } = build()

    const legger = await useCase.execute(caller, 'class-7a', 'sem-1')

    const ali = legger.students.find((s) => s.enrollmentId === 'enr-ali')
    expect(ali).toMatchObject({
      scores: { 'sub-mtk': 80, 'sub-ipa': 90 },
      total: 170,
      average: 85,
    })
    expect(legger.subjects.map((s) => s.name)).toEqual(['Matematika', 'IPA'])
  })

  it('averages over every subject of the class, a subject not sent for the student counting as 0', async () => {
    const { useCase } = build()

    const legger = await useCase.execute(caller, 'class-7a', 'sem-1')

    const of = (id: string) =>
      legger.students.find((s) => s.enrollmentId === id)
    expect(of('enr-budi')).toMatchObject({ total: 90, average: 45, rank: 2 })
    expect(of('enr-ali')).toMatchObject({ total: 170, average: 85, rank: 1 })
    expect(of('enr-cici')?.rank).toBeNull()
  })

  it('reports attendance totals of the semester per student', async () => {
    const { useCase } = build()

    const legger = await useCase.execute(caller, 'class-7a', 'sem-1')

    expect(
      legger.students.find((s) => s.enrollmentId === 'enr-ali')?.absence,
    ).toEqual({
      sickDays: 1,
      excusedDays: 0,
      absentDays: 2,
    })
  })

  it('refuses another homeroom teacher with 403', async () => {
    const { useCase, studentScores } = build(false)

    await expect(
      useCase.execute(caller, 'class-8b', 'sem-1'),
    ).rejects.toBeInstanceOf(ForbiddenException)
    expect(studentScores.findAllForReportCard).not.toHaveBeenCalled()
  })
})
