import type { HomeroomStudent } from './api/homeroomApi'
export type { StudentBiodata } from '../rapor-format/api/raporFormatApi'
export {
  toHomeroomStudentInput,
  type HomeroomClassroomOption,
  type HomeroomCocurricular,
  type HomeroomData,
  type HomeroomExtracurricular,
  type HomeroomStudent,
  type HomeroomStudentInput,
  type Legger,
  type PredicateLetter,
} from './api/homeroomApi'

export type HomeroomAchievement = NonNullable<
  HomeroomStudent['achievements']
>[number]

export interface HomeroomStudentRow extends HomeroomStudent {
  no: number
  classroomId: string
  classroomCode: string
}

export interface StudentSubjectScore {
  subjectId: string
  name: string
  score: number | null
  predicate: string | null
  isComplete: boolean | null
  group: string | null
}

export interface StudentScoreSummary {
  total: number
  average: number | null
  rank: number | null
}
