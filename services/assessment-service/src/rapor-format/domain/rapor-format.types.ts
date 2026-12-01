import type { Signers } from '../../homeroom/application/services/resolve-signers.js'
import type { HomeroomRecordValues } from '../../homeroom/domain/homeroom-record.types.js'
import type { ArrangedEntry } from '../application/services/arrange-rapor-subjects.js'

export const PREDICATE_LETTERS = ['A', 'B', 'C', 'D'] as const
export type ScalePredicate = (typeof PREDICATE_LETTERS)[number]

export interface ScaleBand {
  minScore: number
  letter: ScalePredicate
  label: string
}

export interface RaporFormatSettings {
  printPlace: string | null
  printDate: string | null
  conductScale: ScaleBand[]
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

export type PrintedSubjects = ArrangedEntry<PrintedSubject>[]

export interface PrintedPersonality {
  aspect: string
  description: string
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
  subjects: PrintedSubjects
  total: number
  average: number | null
  rank: number | null
  classSize: number
  extracurriculars: PrintedExtracurricular[]
  personality: PrintedPersonality[]
  absence: { sickDays: number; excusedDays: number; absentDays: number }
  homeroomNote: string | null
  cocurricularNote?: string | null
  parentNote?: string | null
  achievements?: { name: string; note: string }[]
  promotion: string | null
}

export interface RaporPrintData {
  classroomId: string
  semesterId: string
  isEvenSemester: boolean
  settings: RaporFormatSettings
  signers: Signers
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
    predicate: ScalePredicate
    description: string
  }[]
  absence: { sickDays: number; excusedDays: number; absentDays: number }
  achievements?: { name: string; note: string }[]
  record: HomeroomRecordValues
}

export const PERSONALITY_ASPECTS: {
  field: keyof HomeroomRecordValues
  aspect: string
  description: string
}[] = [
  {
    field: 'worshipConduct',
    aspect: 'Ibadah',
    description: 'Pelaksanaan ibadah: shalat, infaq, pengajian, dan lainnya',
  },
  {
    field: 'moralConduct',
    aspect: 'Akhlak',
    description: 'Menjaga lisan, sikap, dan perbuatan, termasuk kedisiplinan',
  },
  {
    field: 'diligence',
    aspect: 'Kerajinan',
    description: 'Pelaksanaan PR, keaktifan belajar, prestasi, dan lainnya',
  },
]
