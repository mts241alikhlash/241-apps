import {
  IAcademicPublicSummaryPort,
  type RawAcademicPublicSummary,
} from '../../../domain/repositories/academic-public-summary.port.js'
import { GetAcademicPublicSummaryUseCase } from './get-academic-public-summary.use-case.js'

function makePort(raw: RawAcademicPublicSummary): IAcademicPublicSummaryPort {
  return {
    getRawSummary: vi.fn().mockResolvedValue(raw),
  }
}

describe('GetAcademicPublicSummaryUseCase', () => {
  it('intersects grade_subject_layouts with active curriculum_subjects, maps null parentLabel, appends unlaid-out subjects, and counts unique subjects', async () => {
    const useCase = new GetAcademicPublicSummaryUseCase(
      makePort({
        academicYear: { id: 'ay-1', name: '2025/2026' },
        activeCurricula: [{ id: 'cur-1', name: 'Kurikulum Merdeka' }],
        gradeAcademicYears: [
          {
            grade: { id: 'g-8', name: 'Kelas VIII', level: 8 },
            curriculum: {
              id: 'cur-1',
              name: 'Kurikulum Merdeka',
              isActive: true,
              deletedAt: null,
              curriculumSubjects: [
                {
                  subjectId: 'sub-math',
                  subject: { id: 'sub-math', code: 'MTK', name: 'Matematika' },
                },
                {
                  subjectId: 'sub-nahwu',
                  subject: { id: 'sub-nahwu', code: 'NHW', name: 'Nahwu' },
                },
              ],
            },
          },
          {
            grade: { id: 'g-7', name: 'Kelas VII', level: 7 },
            curriculum: {
              id: 'cur-1',
              name: 'Kurikulum Merdeka',
              isActive: true,
              deletedAt: null,
              curriculumSubjects: [
                {
                  subjectId: 'sub-math',
                  subject: { id: 'sub-math', code: 'MTK', name: 'Matematika' },
                },
                {
                  subjectId: 'sub-fiqih',
                  subject: { id: 'sub-fiqih', code: 'FQH', name: 'Fiqih' },
                },
                {
                  subjectId: 'sub-indo',
                  subject: {
                    id: 'sub-indo',
                    code: null,
                    name: 'Bahasa Indonesia',
                  },
                },
              ],
            },
          },
        ],
        gradeSubjectLayouts: [
          {
            gradeId: 'g-7',
            subjectId: 'sub-stale',
            parentLabel: 'Peminatan',
            sortOrder: 0,
          },
          {
            gradeId: 'g-7',
            subjectId: 'sub-deleted',
            parentLabel: 'Diniyah',
            sortOrder: 1,
          },
          {
            gradeId: 'g-7',
            subjectId: 'sub-math',
            parentLabel: null,
            sortOrder: 3,
          },
          {
            gradeId: 'g-7',
            subjectId: 'sub-fiqih',
            parentLabel: 'Diniyah',
            sortOrder: 2,
          },
          {
            gradeId: 'g-8',
            subjectId: 'sub-math',
            parentLabel: null,
            sortOrder: 1,
          },
          {
            gradeId: 'g-8',
            subjectId: 'sub-nahwu',
            parentLabel: 'Diniyah',
            sortOrder: 2,
          },
        ],
        activeSubjects: [
          { id: 'sub-math', code: 'MTK', name: 'Matematika' },
          { id: 'sub-fiqih', code: 'FQH', name: 'Fiqih' },
          { id: 'sub-indo', code: null, name: 'Bahasa Indonesia' },
          { id: 'sub-nahwu', code: 'NHW', name: 'Nahwu' },
          { id: 'sub-stale', code: 'STL', name: 'Mapel Non Kurikulum' },
        ],
        classrooms: [
          {
            id: 'cls-8a',
            code: 'VIII-A',
            name: null,
            gradeLevel: 8,
            gradeName: 'Kelas VIII',
          },
          {
            id: 'cls-7b',
            code: 'VII-B',
            name: 'Tahfidz',
            gradeLevel: 7,
            gradeName: 'Kelas VII',
          },
          {
            id: 'cls-7a',
            code: 'VII-A',
            name: null,
            gradeLevel: 7,
            gradeName: 'Kelas VII',
          },
        ],
        extracurriculars: [
          { id: 'ext-2', name: 'Pramuka', description: 'Kepanduan' },
          { id: 'ext-1', name: 'Futsal', description: null },
        ],
      }),
    )

    const result = await useCase.execute()

    expect(result).toEqual({
      academicYear: { name: '2025/2026' },
      curricula: ['Kurikulum Merdeka'],
      primaryCurriculumName: 'Kurikulum Merdeka',
      classroomCount: 3,
      classrooms: ['VII-A', 'VII-B (Tahfidz)', 'VIII-A'],
      subjectCount: 4,
      grades: [
        {
          id: 'g-7',
          name: 'Kelas VII',
          level: 7,
          curriculumName: 'Kurikulum Merdeka',
          subjectGroups: [
            {
              label: 'Diniyah',
              subjects: [{ code: 'FQH', name: 'Fiqih' }],
            },
            {
              label: 'Umum & Utama',
              subjects: [
                { code: 'MTK', name: 'Matematika' },
                { code: null, name: 'Bahasa Indonesia' },
              ],
            },
          ],
        },
        {
          id: 'g-8',
          name: 'Kelas VIII',
          level: 8,
          curriculumName: 'Kurikulum Merdeka',
          subjectGroups: [
            {
              label: 'Umum & Utama',
              subjects: [{ code: 'MTK', name: 'Matematika' }],
            },
            {
              label: 'Diniyah',
              subjects: [{ code: 'NHW', name: 'Nahwu' }],
            },
          ],
        },
      ],
      extracurriculars: [
        { id: 'ext-1', name: 'Futsal', description: null },
        { id: 'ext-2', name: 'Pramuka', description: 'Kepanduan' },
      ],
    })
  })

  it('falls back to active curriculum_subjects under Umum & Utama when a grade has zero grade_subject_layouts', async () => {
    const useCase = new GetAcademicPublicSummaryUseCase(
      makePort({
        academicYear: { id: 'ay-1', name: '2025/2026' },
        activeCurricula: [{ id: 'cur-1', name: 'Kurikulum Merdeka' }],
        gradeAcademicYears: [
          {
            grade: { id: 'g-7', name: 'Kelas VII', level: 7 },
            curriculum: {
              id: 'cur-1',
              name: 'Kurikulum Merdeka',
              isActive: true,
              deletedAt: null,
              curriculumSubjects: [
                {
                  subjectId: 'sub-2',
                  subject: { id: 'sub-2', code: 'IPA', name: 'IPA' },
                },
                {
                  subjectId: 'sub-1',
                  subject: { id: 'sub-1', code: 'AQD', name: 'Aqidah Akhlak' },
                },
              ],
            },
          },
        ],
        gradeSubjectLayouts: [],
        activeSubjects: [
          { id: 'sub-1', code: 'AQD', name: 'Aqidah Akhlak' },
          { id: 'sub-2', code: 'IPA', name: 'IPA' },
        ],
        classrooms: [],
        extracurriculars: [],
      }),
    )

    const result = await useCase.execute()

    expect(result.subjectCount).toBe(2)
    expect(result.grades).toEqual([
      {
        id: 'g-7',
        name: 'Kelas VII',
        level: 7,
        curriculumName: 'Kurikulum Merdeka',
        subjectGroups: [
          {
            label: 'Umum & Utama',
            subjects: [
              { code: 'AQD', name: 'Aqidah Akhlak' },
              { code: 'IPA', name: 'IPA' },
            ],
          },
        ],
      },
    ])
  })

  it('returns unique curricula, sets primaryCurriculumName to curricula[0], and preserves per-grade curriculumName across multiple curricula', async () => {
    const useCase = new GetAcademicPublicSummaryUseCase(
      makePort({
        academicYear: { id: 'ay-1', name: '2025/2026' },
        activeCurricula: [
          { id: 'cur-2', name: 'K13 Pesantren' },
          { id: 'cur-1', name: 'Kurikulum Merdeka' },
        ],
        gradeAcademicYears: [
          {
            grade: { id: 'g-7', name: 'Kelas VII', level: 7 },
            curriculum: {
              id: 'cur-1',
              name: 'Kurikulum Merdeka',
              isActive: true,
              deletedAt: null,
              curriculumSubjects: [
                {
                  subjectId: 'sub-1',
                  subject: { id: 'sub-1', code: 'MTK', name: 'Matematika' },
                },
              ],
            },
          },
          {
            grade: { id: 'g-8', name: 'Kelas VIII', level: 8 },
            curriculum: {
              id: 'cur-2',
              name: 'K13 Pesantren',
              isActive: true,
              deletedAt: null,
              curriculumSubjects: [
                {
                  subjectId: 'sub-2',
                  subject: { id: 'sub-2', code: 'FQH', name: 'Fiqih' },
                },
              ],
            },
          },
          {
            grade: { id: 'g-9', name: 'Kelas IX', level: 9 },
            curriculum: {
              id: 'cur-2',
              name: 'K13 Pesantren',
              isActive: true,
              deletedAt: null,
              curriculumSubjects: [
                {
                  subjectId: 'sub-2',
                  subject: { id: 'sub-2', code: 'FQH', name: 'Fiqih' },
                },
              ],
            },
          },
        ],
        gradeSubjectLayouts: [],
        activeSubjects: [
          { id: 'sub-1', code: 'MTK', name: 'Matematika' },
          { id: 'sub-2', code: 'FQH', name: 'Fiqih' },
        ],
        classrooms: [],
        extracurriculars: [],
      }),
    )

    const result = await useCase.execute()

    expect(result.curricula).toEqual(['Kurikulum Merdeka', 'K13 Pesantren'])
    expect(result.primaryCurriculumName).toBe('Kurikulum Merdeka')
    expect(result.grades.map((grade) => grade.curriculumName)).toEqual([
      'Kurikulum Merdeka',
      'K13 Pesantren',
      'K13 Pesantren',
    ])
    expect(result.subjectCount).toBe(2)
  })

  it('falls back to activeCurricula when grades have no active curriculum assignment and keeps layouts when curriculumSubjects is empty', async () => {
    const useCase = new GetAcademicPublicSummaryUseCase(
      makePort({
        academicYear: { id: 'ay-1', name: '2025/2026' },
        activeCurricula: [{ id: 'cur-1', name: 'Kurikulum Merdeka' }],
        gradeAcademicYears: [
          {
            grade: { id: 'g-7', name: 'Kelas VII', level: 7 },
            curriculum: {
              id: 'cur-old',
              name: 'Kurikulum Lama',
              isActive: false,
              deletedAt: null,
              curriculumSubjects: [],
            },
          },
        ],
        gradeSubjectLayouts: [
          {
            gradeId: 'g-7',
            subjectId: 'sub-1',
            parentLabel: null,
            sortOrder: 1,
          },
        ],
        activeSubjects: [{ id: 'sub-1', code: 'MTK', name: 'Matematika' }],
        classrooms: [],
        extracurriculars: [],
      }),
    )

    const result = await useCase.execute()

    expect(result.curricula).toEqual(['Kurikulum Merdeka'])
    expect(result.primaryCurriculumName).toBe('Kurikulum Merdeka')
    expect(result.grades).toEqual([
      {
        id: 'g-7',
        name: 'Kelas VII',
        level: 7,
        curriculumName: null,
        subjectGroups: [
          {
            label: 'Umum & Utama',
            subjects: [{ code: 'MTK', name: 'Matematika' }],
          },
        ],
      },
    ])
    expect(result.subjectCount).toBe(1)
  })

  it('returns empty academic fields while still returning active extracurriculars when no active academic year exists', async () => {
    const useCase = new GetAcademicPublicSummaryUseCase(
      makePort({
        academicYear: null,
        activeCurricula: [],
        gradeAcademicYears: [],
        gradeSubjectLayouts: [],
        activeSubjects: [],
        classrooms: [],
        extracurriculars: [
          { id: 'ext-2', name: 'Tahfidz', description: 'Hafalan Al-Quran' },
          { id: 'ext-1', name: 'Kaligrafi', description: null },
        ],
      }),
    )

    const result = await useCase.execute()

    expect(result).toEqual({
      academicYear: null,
      curricula: [],
      primaryCurriculumName: null,
      classroomCount: 0,
      classrooms: [],
      subjectCount: 0,
      grades: [],
      extracurriculars: [
        { id: 'ext-1', name: 'Kaligrafi', description: null },
        { id: 'ext-2', name: 'Tahfidz', description: 'Hafalan Al-Quran' },
      ],
    })
  })
})
