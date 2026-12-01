import { ForbiddenException, NotFoundException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEnrollmentLookupPort } from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { IAttendanceRepository } from '../../../attendance/domain/repositories/attendance.repository.js'
import type { IStudentScoreRepository } from '../../../assessment/domain/repositories/student-score.repository.js'
import type { IHomeroomRecordRepository } from '../../../homeroom/domain/repositories/homeroom-record.repository.js'
import type { HomeroomAccessService } from '../../../homeroom/application/services/homeroom-access.service.js'
import type { IRaporFormatRepository } from '../../domain/repositories/rapor-format.repository.js'
import type { IProfileLookupPort } from '../../../platform/profile-lookup/profile-lookup.port.js'
import {
  defaultRaporFormatSettings,
  GetRaporFormatSettingsUseCase,
} from './rapor-settings.use-case.js'
import {
  BuildRaporDataUseCase,
  classNameWithWords,
} from './build-rapor-data.use-case.js'

const caller = { id: 'user-1', permissions: ['homeroom-records.read'] }
const CLASS_ID = 'cls-7a'

function scoreRow(
  enrollmentId: string,
  subjectId: string,
  name: string,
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
        subject: { id: subjectId, name, code: null },
        classroom: { gradeId: 'g7', academicYearId: 'y1' },
        assessmentWeights: [{ type: 'DAILY' as const, weight: 100 }],
      },
    },
  }
}

function build(
  options: {
    ensure?: 'ok' | 'refuse'
    enrollments?: string[]
    supervisor?: 'none' | 'ok' | 'fail'
    profile?: 'ok' | 'missing'
  } = {},
) {
  const ensure = vi.fn()
  if (options.ensure === 'refuse') {
    ensure.mockRejectedValue(new ForbiddenException('refused'))
  } else {
    ensure.mockResolvedValue(undefined)
  }
  const enrollmentIds = options.enrollments ?? ['enr-ali', 'enr-budi']
  const scores: Record<string, ReturnType<typeof scoreRow>[]> = {
    'enr-ali': [scoreRow('enr-ali', 'mtk', 'Matematika', 80)],
    'enr-budi': [scoreRow('enr-budi', 'mtk', 'Matematika', 90)],
  }
  const academic = {
    findSetting: vi.fn().mockResolvedValue({ defaultPassingScore: 75 }),
    findSemester: vi.fn().mockResolvedValue({
      id: 'sem-2',
      typeName: 'Genap',
      academicYearName: '2026/2027',
    }),
    listClassrooms: vi.fn().mockResolvedValue([
      {
        id: CLASS_ID,
        code: '7A',
        name: '7A',
        gradeId: 'g7',
        gradeLevel: 7,
        gradeName: 'VII',
      },
    ]),
    findHomeroomSupervisor:
      options.supervisor === 'fail'
        ? vi.fn().mockRejectedValue(new Error('academic down'))
        : vi
            .fn()
            .mockResolvedValue(
              options.supervisor === 'none'
                ? null
                : { employeeId: 'emp-siti', userId: 'user-siti' },
            ),
  } as unknown as IAcademicLookupPort
  const profiles = {
    findByUserIds: vi
      .fn()
      .mockResolvedValue(
        options.profile === 'missing'
          ? []
          : [{ userId: 'user-siti', name: 'Siti Aminah, S.Pd.' }],
      ),
  } as unknown as IProfileLookupPort
  const enrollmentLookup = {
    listByClassroom: vi.fn().mockResolvedValue(
      enrollmentIds.map((id) => ({
        id,
        studentId: `stu-${id}`,
        classroomId: CLASS_ID,
        semesterId: 'sem-2',
        status: 'ACTIVE',
        studentUserId: null,
        studentNis: `NIS-${id}`,
        studentNisn: null,
        studentName: id === 'enr-ali' ? 'Ali' : 'Budi',
      })),
    ),
  } as unknown as IEnrollmentLookupPort
  const studentScores = {
    findAllForReportCard: vi.fn((id: string) =>
      Promise.resolve(scores[id] ?? []),
    ),
  } as unknown as IStudentScoreRepository
  const records = {
    findByEnrollmentIds: vi.fn().mockResolvedValue([]),
  } as unknown as IHomeroomRecordRepository
  const attendance = {
    getStatusCounts: vi
      .fn()
      .mockResolvedValue({ sick: 1, excused: 0, absent: 0 }),
  } as unknown as IAttendanceRepository
  const raporFormat = {
    findSubjectLayout: vi.fn().mockResolvedValue([]),
  } as unknown as IRaporFormatRepository
  const settingsUseCase = new GetRaporFormatSettingsUseCase({
    findSettings: vi.fn().mockResolvedValue({
      ...defaultRaporFormatSettings(),
      homeroomName: 'Settings Wali',
      homeroomNiat: 'NIAT-SETTINGS',
    }),
  } as unknown as IRaporFormatRepository)

  const useCase = new BuildRaporDataUseCase(
    { ensure } as unknown as HomeroomAccessService,
    academic,
    enrollmentLookup,
    studentScores,
    records,
    attendance,
    raporFormat,
    settingsUseCase,
    profiles,
  )
  return { useCase, ensure, academic, profiles }
}

describe('BuildRaporDataUseCase', () => {
  it('signs with the homeroom teacher of the class and a dash for NIAT', async () => {
    const { useCase } = build()

    const data = await useCase.execute(caller, CLASS_ID, 'sem-2')

    expect(data.settings.homeroomName).toBe('Siti Aminah, S.Pd.')
    expect(data.settings.homeroomNiat).toBeNull()
  })

  it('falls back to the settings homeroom name and NIAT when the class has no supervisor', async () => {
    const { useCase } = build({ supervisor: 'none' })

    const data = await useCase.execute(caller, CLASS_ID, 'sem-2')

    expect(data.settings.homeroomName).toBe('Settings Wali')
    expect(data.settings.homeroomNiat).toBe('NIAT-SETTINGS')
  })

  it('falls back to the settings homeroom name when the supervisor lookup fails', async () => {
    const { useCase } = build({ supervisor: 'fail' })

    const data = await useCase.execute(caller, CLASS_ID, 'sem-2')

    expect(data.settings.homeroomName).toBe('Settings Wali')
    expect(data.settings.homeroomNiat).toBe('NIAT-SETTINGS')
  })

  it('falls back to the settings homeroom name when the teacher profile is missing', async () => {
    const { useCase } = build({ profile: 'missing' })

    const data = await useCase.execute(caller, CLASS_ID, 'sem-2')

    expect(data.settings.homeroomName).toBe('Settings Wali')
    expect(data.settings.homeroomNiat).toBe('NIAT-SETTINGS')
  })

  it('looks up the homeroom teacher once for the whole class', async () => {
    const { useCase, academic, profiles } = build({
      enrollments: ['enr-ali', 'enr-budi', 'enr-cahya'],
    })

    await useCase.execute(caller, CLASS_ID, 'sem-2')

    expect(academic.findHomeroomSupervisor).toHaveBeenCalledTimes(1)
    expect(academic.findHomeroomSupervisor).toHaveBeenCalledWith(
      CLASS_ID,
      'sem-2',
    )
    expect(profiles.findByUserIds).toHaveBeenCalledTimes(1)
  })

  it('refuses a caller who does not supervise the class', async () => {
    const { useCase } = build({ ensure: 'refuse' })

    await expect(useCase.execute(caller, CLASS_ID, 'sem-2')).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('assembles every student of the class with the class average and rank', async () => {
    const { useCase, ensure } = build()

    const data = await useCase.execute(caller, CLASS_ID, 'sem-2')

    expect(ensure).toHaveBeenCalledWith(caller, CLASS_ID, 'sem-2', 'read')
    expect(data.isEvenSemester).toBe(true)
    expect(data.students.map((s) => s.studentName)).toEqual(['Ali', 'Budi'])
    expect(data.students[0].className).toBe('VII (Tujuh)')
    expect(data.students[0].semesterLabel).toBe('2 (Genap)')
    expect(data.students[0].groups[0].entries[0].subject.classAverage).toBe(85)
    expect(data.students[1].rank).toBe(1)
    expect(data.students[0].absence.sickDays).toBe(1)
  })

  it('prints one student when an enrollment of the class is asked for', async () => {
    const { useCase } = build()

    const data = await useCase.execute(caller, CLASS_ID, 'sem-2', 'enr-budi')

    expect(data.students.map((s) => s.enrollmentId)).toEqual(['enr-budi'])
  })

  it('refuses a student who is not enrolled in the class', async () => {
    const { useCase } = build()

    await expect(
      useCase.execute(caller, CLASS_ID, 'sem-2', 'enr-other'),
    ).rejects.toThrow(NotFoundException)
  })
})

describe('classNameWithWords', () => {
  it('spells the grade level after the grade name', () => {
    expect(classNameWithWords('VII', 7)).toBe('VII (Tujuh)')
    expect(classNameWithWords('IX', 9)).toBe('IX (Sembilan)')
  })

  it('returns the grade name alone when the level is unknown', () => {
    expect(classNameWithWords('VII', null)).toBe('VII')
    expect(classNameWithWords(null, 7)).toBeNull()
  })
})
