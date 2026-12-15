import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'

export type PredicateLetter = 'A' | 'B' | 'C' | 'D'

export interface HomeroomExtracurricular {
  name: string
  score: number | null
  grade: PredicateLetter | null
  description?: string | null
}

export interface HomeroomCocurricular {
  dimension: string
  level: string
  predicate: string
  description: string
}

export interface HomeroomStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn?: string | null
  gender?: 'MALE' | 'FEMALE' | null
  birthPlace?: string | null
  birthDate?: string | null
  extracurriculars: HomeroomExtracurricular[]
  cocurriculars: HomeroomCocurricular[]
  achievements?: {
    name: string
    note: string
    level: string | null
    rank: string | null
    field: string | null
  }[]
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
  promotionStatus: 'PROMOTED' | 'RETAINED' | null
  promotionTarget: string | null
}

export type HomeroomStudentInput = Pick<
  HomeroomStudent,
  | 'enrollmentId'
  | 'extracurriculars'
  | 'worshipConduct'
  | 'moralConduct'
  | 'diligence'
  | 'discipline'
  | 'neatness'
  | 'cleanliness'
  | 'sickDays'
  | 'excusedDays'
  | 'absentDays'
  | 'homeroomNote'
  | 'cocurricularNote'
  | 'promotionStatus'
  | 'promotionTarget'
>

export const toHomeroomStudentInput = (
  student: HomeroomStudent,
): HomeroomStudentInput => ({
  enrollmentId: student.enrollmentId,
  extracurriculars: student.extracurriculars,
  worshipConduct: student.worshipConduct,
  moralConduct: student.moralConduct,
  diligence: student.diligence,
  discipline: student.discipline,
  neatness: student.neatness,
  cleanliness: student.cleanliness,
  sickDays: student.sickDays,
  excusedDays: student.excusedDays,
  absentDays: student.absentDays,
  homeroomNote: student.homeroomNote,
  cocurricularNote: student.cocurricularNote,
  promotionStatus: student.promotionStatus,
  promotionTarget: student.promotionTarget,
})

export interface HomeroomData {
  classroomId: string
  semesterId: string
  isEvenSemester: boolean
  isLocked?: boolean
  cocurricularActivityCount: number
  students: HomeroomStudent[]
}

export interface Legger {
  classroomId: string
  semesterId: string
  subjects: {
    subjectId: string
    name: string
    code: string | null
    group: string | null
  }[]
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
  getClassrooms: (semesterId?: string, options?: { mineOnly?: boolean }) =>
    api.get<ApiSingleResponse<HomeroomClassroomOption[]>>(
      '/homeroom/classrooms',
      {
        params: { semesterId, mineOnly: options?.mineOnly ? true : undefined },
      },
    ),
  getLegger: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<Legger>>(
      `/homeroom/classrooms/${classroomId}/legger`,
      { params: { semesterId } },
    ),
  downloadLeggerPdf: (classroomId: string, semesterId?: string) =>
    api.get<Blob>(`/homeroom/classrooms/${classroomId}/legger/pdf`, {
      params: { semesterId },
      responseType: 'blob',
    }),
  getData: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<HomeroomData>>(
      `/homeroom/classrooms/${classroomId}/data`,
      { params: { semesterId } },
    ),
  saveData: (
    classroomId: string,
    students: HomeroomStudentInput[],
    semesterId?: string,
  ) =>
    api.put<ApiSingleResponse<{ saved: number }>>(
      `/homeroom/classrooms/${classroomId}/data`,
      { students },
      { params: { semesterId } },
    ),
  lockClassroom: (classroomId: string, semesterId?: string) =>
    api.post<ApiSingleResponse<{ isLocked: boolean; published: number }>>(
      `/homeroom/classrooms/${classroomId}/lock`,
      {},
      { params: { semesterId } },
    ),
  unlockClassroom: (classroomId: string, semesterId?: string) =>
    api.post<ApiSingleResponse<{ isLocked: boolean; unpublished: number }>>(
      `/homeroom/classrooms/${classroomId}/unlock`,
      {},
      { params: { semesterId } },
    ),
}
