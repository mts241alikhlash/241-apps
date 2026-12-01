import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type PredicateLetter = 'A' | 'B' | 'C' | 'D'

export interface HomeroomExtracurricular {
  name: string
  score: number | null
  grade: PredicateLetter | null
  description?: string | null
}

export interface HomeroomStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  extracurriculars: HomeroomExtracurricular[]
  achievements?: { name: string; note: string }[]
  worshipConduct: PredicateLetter | null
  moralConduct: PredicateLetter | null
  diligence: PredicateLetter | null
  discipline: PredicateLetter | null
  neatness: PredicateLetter | null
  cleanliness: PredicateLetter | null
  sickDays: number
  excusedDays: number
  absentDays: number
  homeroomNote: string | null
  cocurricularNote?: string | null
  parentNote?: string | null
  promotionStatus: 'PROMOTED' | 'RETAINED' | null
  promotionTarget: string | null
}

export interface HomeroomData {
  classroomId: string
  semesterId: string
  isEvenSemester: boolean
  students: HomeroomStudent[]
}

export interface Legger {
  classroomId: string
  semesterId: string
  subjects: { subjectId: string; name: string; code: string | null }[]
  students: {
    enrollmentId: string
    studentName: string | null
    studentNis: string | null
    scores: Record<string, number>
    total: number
    average: number | null
    rank: number | null
    absence: { sickDays: number; excusedDays: number; absentDays: number }
  }[]
}

export interface HomeroomClassroomOption {
  id: string
  code: string
  name: string | null
  gradeId: string | null
  gradeName: string | null
  gradeLevel: number | null
}

export const homeroomApi = {
  getClassrooms: (semesterId?: string) =>
    api.get<ApiSingleResponse<HomeroomClassroomOption[]>>(
      '/homeroom/classrooms',
      { params: { semesterId } },
    ),
  getLegger: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<Legger>>(
      `/homeroom/classrooms/${classroomId}/legger`,
      { params: { semesterId } },
    ),
  getData: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<HomeroomData>>(
      `/homeroom/classrooms/${classroomId}/data`,
      { params: { semesterId } },
    ),
  saveData: (
    classroomId: string,
    students: HomeroomStudent[],
    semesterId?: string,
  ) =>
    api.put<ApiSingleResponse<{ saved: number }>>(
      `/homeroom/classrooms/${classroomId}/data`,
      { students },
      { params: { semesterId } },
    ),
}
