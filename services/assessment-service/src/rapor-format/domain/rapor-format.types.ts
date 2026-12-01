import type { HomeroomRecordValues } from '../../homeroom/domain/homeroom-record.types.js'
import type { ArrangedGroup } from '../application/services/arrange-rapor-subjects.js'

export const RAPOR_GROUP_CODES = [
  'SHARIAH',
  'HUMANITIES',
  'NATURAL_SCIENCES',
  'FLAGSHIP_PROGRAM',
] as const
export type RaporGroupCode = (typeof RAPOR_GROUP_CODES)[number]

export const PREDICATE_LETTERS = ['A', 'B', 'C', 'D'] as const
export type ScalePredicate = (typeof PREDICATE_LETTERS)[number]

export interface ScaleBand {
  minScore: number
  letter: ScalePredicate
  label: string
}

export interface RaporFormatSettings {
  schoolAddress: string | null
  principalName: string | null
  principalNiat: string | null
  homeroomName: string | null
  homeroomNiat: string | null
  subjectScale: ScaleBand[]
  conductScale: ScaleBand[]
}

export interface SubjectLayoutEntry {
  subjectId: string
  groupCode: RaporGroupCode
  parentLabel: string | null
  sortOrder: number
}

export interface PrintedSubject {
  subjectId: string
  name: string
  code: string | null
  score: number
  letter: ScalePredicate
  predicateLabel: string
  words: string
  classAverage: number | null
}

export type PrintedGroups = ArrangedGroup<PrintedSubject>[]

export interface PrintedPersonality {
  aspect: string
  letter: ScalePredicate | null
}

export interface PrintedExtracurricular {
  name: string
  predicate: string | null
  description: string | null
}

export interface PrintedStudent {
  enrollmentId: string
  studentName: string
  studentNis: string
  className: string
  semesterLabel: string
  academicYearName: string
  groups: PrintedGroups
  total: number
  average: number | null
  rank: number | null
  classSize: number
  extracurriculars: PrintedExtracurricular[]
  personality: PrintedPersonality[]
  absence: { sickDays: number; excusedDays: number; absentDays: number }
  homeroomNote: string | null
  cocurricularNote?: string | null
  promotion: string | null
}

export interface RaporPrintData {
  classroomId: string
  semesterId: string
  isEvenSemester: boolean
  settings: RaporFormatSettings
  students: PrintedStudent[]
}

export interface RaporStudentInput {
  enrollmentId: string
  studentName: string
  studentNis: string
  subjects: {
    subjectId: string
    name: string
    code: string | null
    scoreValue: number
  }[]
  absence: { sickDays: number; excusedDays: number; absentDays: number }
  record: HomeroomRecordValues
}

export const PERSONALITY_ASPECTS: {
  field: keyof HomeroomRecordValues
  aspect: string
}[] = [
  { field: 'worshipConduct', aspect: 'Kelakuan: a. Ketaatan beribadah' },
  { field: 'moralConduct', aspect: 'Kelakuan: b. Upaya peningkatan akhlaq' },
  { field: 'diligence', aspect: 'Kerajinan' },
  { field: 'discipline', aspect: 'Kedisiplinan' },
  { field: 'neatness', aspect: 'Kerapihan' },
  { field: 'cleanliness', aspect: 'Kebersihan' },
]
