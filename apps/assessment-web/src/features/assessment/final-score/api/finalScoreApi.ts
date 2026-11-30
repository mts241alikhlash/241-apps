import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiSingleResponse } from '@mts241alikhlash/web-shared/types/api'
import type { HomeroomClassroomOption } from '../../homeroom/api/homeroomApi'

export interface FinalScoreStudent {
  enrollmentId: string
  studentName: string | null
  studentNis: string | null
  daily: number | null
  assignment: number | null
  midterm: number | null
  final: number | null
  score: number | null
  predicate: string | null
  isComplete: boolean | null
}

export interface FinalScoreSubject {
  subjectId: string
  name: string
  code: string | null
  passingScore: number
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
  getClassroom: (classroomId: string, semesterId?: string) =>
    api.get<ApiSingleResponse<ClassFinalScores>>(
      `/final-scores/classrooms/${classroomId}`,
      { params: { semesterId } },
    ),
}
