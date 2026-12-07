import { ServiceUnavailableException } from '@nestjs/common'
import { SearchStudentsUseCase } from './search-students.use-case.js'

const STUDENTS = [
  {
    id: 'stu-1',
    userId: 'u-1',
    nis: '24001',
    nisn: '0011223344',
    activeClassroomId: 'cls-1',
  },
  {
    id: 'stu-2',
    userId: 'u-2',
    nis: '24002',
    nisn: '0099887766',
    activeClassroomId: 'cls-2',
  },
  {
    id: 'stu-3',
    userId: 'u-3',
    nis: '24003',
    nisn: '0055443322',
    activeClassroomId: null,
  },
]

const PROFILES = [
  {
    userId: 'u-1',
    name: 'Zaid Al-Harits',
    gender: 'MALE',
    birthPlace: 'Garut',
    birthDate: '2012-01-10T00:00:00.000Z',
  },
  {
    userId: 'u-2',
    name: 'Aisyah Putri',
    gender: 'FEMALE',
    birthPlace: 'Bandung',
    birthDate: '2012-03-15T00:00:00.000Z',
  },
  {
    userId: 'u-3',
    name: 'Budi Santoso',
    gender: 'MALE',
    birthPlace: 'Tasikmalaya',
    birthDate: '2012-06-20T00:00:00.000Z',
  },
]

describe('SearchStudentsUseCase', () => {
  it('joins students, profiles, and classrooms, filters by name/nis/nisn, sorts by name, and limits', async () => {
    const useCase = new SearchStudentsUseCase(
      {
        listActiveStudents: vi.fn().mockResolvedValue(STUDENTS),
      },
      {
        findByUserIds: vi.fn().mockResolvedValue(PROFILES),
      },
      {
        getActiveAcademicYear: vi
          .fn()
          .mockResolvedValue({ id: 'ay-1', name: '2026/2027' }),
        listClassroomsByAcademicYear: vi.fn().mockResolvedValue([
          {
            id: 'cls-1',
            code: '7A',
            name: 'Kelas 7A',
            gradeLevel: 7,
            gradeName: 'VII',
          },
          {
            id: 'cls-2',
            code: '8B',
            name: null,
            gradeLevel: 8,
            gradeName: 'VIII',
          },
        ]),
      },
    )

    const all = await useCase.execute({ limit: 2 })
    expect(all.degraded).toBe(false)
    expect(all.items).toEqual([
      {
        id: 'stu-2',
        userId: 'u-2',
        name: 'Aisyah Putri',
        nis: '24002',
        nisn: '0099887766',
        gender: 'FEMALE',
        birthPlace: 'Bandung',
        birthDate: '2012-03-15T00:00:00.000Z',
        classroomName: '8B',
      },
      {
        id: 'stu-3',
        userId: 'u-3',
        name: 'Budi Santoso',
        nis: '24003',
        nisn: '0055443322',
        gender: 'MALE',
        birthPlace: 'Tasikmalaya',
        birthDate: '2012-06-20T00:00:00.000Z',
        classroomName: null,
      },
    ])

    const byName = await useCase.execute({ search: 'zaid' })
    expect(byName.items.map((i) => i.id)).toEqual(['stu-1'])
    expect(byName.items[0]?.classroomName).toBe('Kelas 7A')

    const byNis = await useCase.execute({ search: '24002' })
    expect(byNis.items.map((i) => i.id)).toEqual(['stu-2'])

    const byNisn = await useCase.execute({ search: '005544' })
    expect(byNisn.items.map((i) => i.id)).toEqual(['stu-3'])
  })

  it('returns empty items with degraded=true when student-service or profile-batch fails', async () => {
    const studentDown = new SearchStudentsUseCase(
      {
        listActiveStudents: vi
          .fn()
          .mockRejectedValue(new ServiceUnavailableException('student down')),
      },
      { findByUserIds: vi.fn() },
      {
        getActiveAcademicYear: vi.fn(),
        listClassroomsByAcademicYear: vi.fn(),
      },
    )
    await expect(studentDown.execute({ search: 'a' })).resolves.toEqual({
      items: [],
      degraded: true,
    })

    const profileDown = new SearchStudentsUseCase(
      {
        listActiveStudents: vi.fn().mockResolvedValue(STUDENTS),
      },
      {
        findByUserIds: vi.fn().mockRejectedValue(new Error('timeout')),
      },
      {
        getActiveAcademicYear: vi.fn().mockResolvedValue(null),
        listClassroomsByAcademicYear: vi.fn(),
      },
    )
    await expect(profileDown.execute({})).resolves.toEqual({
      items: [],
      degraded: true,
    })
  })

  it('resolves classroomName as null with degraded=true when academic-service fails', async () => {
    const academicDown = new SearchStudentsUseCase(
      {
        listActiveStudents: vi.fn().mockResolvedValue([STUDENTS[0]]),
      },
      {
        findByUserIds: vi.fn().mockResolvedValue([PROFILES[0]]),
      },
      {
        getActiveAcademicYear: vi
          .fn()
          .mockRejectedValue(new ServiceUnavailableException('academic down')),
        listClassroomsByAcademicYear: vi.fn(),
      },
    )

    await expect(academicDown.execute({})).resolves.toEqual({
      items: [
        {
          id: 'stu-1',
          userId: 'u-1',
          name: 'Zaid Al-Harits',
          nis: '24001',
          nisn: '0011223344',
          gender: 'MALE',
          birthPlace: 'Garut',
          birthDate: '2012-01-10T00:00:00.000Z',
          classroomName: null,
        },
      ],
      degraded: true,
    })
  })

  it('returns empty items with degraded=false when no active students exist', async () => {
    const findByUserIds = vi.fn()
    const useCase = new SearchStudentsUseCase(
      {
        listActiveStudents: vi.fn().mockResolvedValue([]),
      },
      { findByUserIds },
      {
        getActiveAcademicYear: vi.fn(),
        listClassroomsByAcademicYear: vi.fn(),
      },
    )

    await expect(useCase.execute({})).resolves.toEqual({
      items: [],
      degraded: false,
    })
    expect(findByUserIds).not.toHaveBeenCalled()
  })
})
