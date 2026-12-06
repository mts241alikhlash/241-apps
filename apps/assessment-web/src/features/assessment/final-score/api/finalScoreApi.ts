import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import type { HomeroomClassroomOption } from '../../homeroom/api/homeroomApi'

export interface FinalScoreItem {
  name: string
  type: string
  score: number
  maxScore: number
  weight: number
  adjusted?: boolean
  originalScore?: number | null
}

export interface FinalScoreStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  studentNisn: string | null
  daily: number | null
  assignment: number | null
  practical: number | null
  midterm: number | null
  final: number | null
  score: number | null
  predicate: string | null
  isComplete: boolean | null
  manualScore?: number | null
  calculatedScore?: number | null
  typeWeights: Record<string, number>
  missingTypes?: string[]
  items: FinalScoreItem[]
}

export interface FinalScoreSubject {
  subjectId: string
  name: string
  code: string | null
  passingScore: number
  canEditManual?: boolean
  submission?: { submittedAt: string; submittedByName: string | null } | null
  hasUnsentChanges?: boolean
  students: FinalScoreStudent[]
}

export interface ClassFinalScores {
  classroomId: string
  semesterId: string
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
      null,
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
}
