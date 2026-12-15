import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import type { HomeroomClassroomOption } from '../../homeroom/api/homeroomApi'

export interface FinalScoreItem {
  name: string
  type: string
  score: number | null
  maxScore: number
  value: number
  adjusted?: boolean
  originalScore?: number | null
}

export interface FinalScoreStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  studentGender?: string | null
  studentBirthPlace?: string | null
  studentBirthDate?: string | null
  sumatif: number | null
  sas: number | null
  score: number | null
  predicate: string | null
  competency?: string | null
  isComplete: boolean | null
  manualScore?: number | null
  calculatedScore?: number | null
  weights: { sumatif: number; sas: number }
  items: FinalScoreItem[]
}

export interface FinalScoreSubject {
  subjectId: string
  name: string
  code: string | null
  teacherName?: string | null
  passingScore: number
  canEditManual?: boolean
  teachingAssignmentId?: string | null
  submission?: { submittedAt: string; submittedByName: string | null } | null
  hasUnsentChanges?: boolean
  students: FinalScoreStudent[]
}

export interface ClassFinalScores {
  classroomId: string
  semesterId: string
  isLocked?: boolean
  subjects: FinalScoreSubject[]
}

export const finalScoreApi = {
  getClassrooms: (semesterId?: string) =>
    api.get<ApiSingleResponse<HomeroomClassroomOption[]>>(
      '/final-scores/classrooms',
      { params: { semesterId } },
    ),
  saveManual: (
    classroomId: string,
    subjectId: string,
    scores: { enrollmentId: string; score: number | null }[],
    semesterId?: string,
  ) =>
    api.put(
      `/final-scores/classrooms/${classroomId}/subjects/${subjectId}/manual`,
      { scores },
      { params: { semesterId } },
    ),
  submit: (classroomId: string, subjectId: string, semesterId?: string) =>
    api.post(
      `/final-scores/classrooms/${classroomId}/subjects/${subjectId}/submissions`,
      {},
      { params: { semesterId } },
    ),
  downloadPdf: (classroomId: string, subjectId: string, semesterId?: string) =>
    api.get<Blob>(
      `/final-scores/classrooms/${classroomId}/subjects/${subjectId}/pdf`,
      { params: { semesterId }, responseType: 'blob' },
    ),
  getClassroom: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<ClassFinalScores>>(
      `/final-scores/classrooms/${classroomId}`,
      { params: { semesterId } },
    ),
  getSubject: async (
    classroomId: string,
    subjectId: string,
    semesterId?: string,
  ): Promise<{ subject: FinalScoreSubject | null; isLocked: boolean }> => {
    const res = await api.get<ApiSingleResponse<ClassFinalScores>>(
      `/final-scores/classrooms/${classroomId}`,
      { params: { semesterId } },
    )
    const data = res.data.data
    return {
      subject: data.subjects.find((s) => s.subjectId === subjectId) ?? null,
      isLocked: data.isLocked ?? false,
    }
  },
}
