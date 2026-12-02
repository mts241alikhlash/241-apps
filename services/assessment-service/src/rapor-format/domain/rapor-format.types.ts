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

export interface UnscoredSubject {
  subjectId: string
  name: string
}

export interface PrintedStudent {
  isDraft: boolean
  unscoredSubjects: UnscoredSubject[]
  enrollmentId: string
  studentName: string
  studentNis: string
  studentNisn: string | null
  className: string
  classCode: string
  phase: string | null
  semesterLabel: string
  semesterName: string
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
  cocurriculars?: {
    dimension: string
    level: string
    predicate: string
    description: string
  }[]
  achievements?: {
    name: string
    level: string | null
    rank: string | null
    field: string | null
  }[]
  rekap?: RekapScores
  biodata?: StudentBiodata
  promotion: string | null
}

export interface RaporSchool {
  name: string | null
  addressLines: string[]
}

export interface RaporPrintData {
  school: RaporSchool
  classroomId: string
  semesterId: string
  isEvenSemester: boolean
  settings: RaporFormatSettings
  signers: Signers
  students: PrintedStudent[]
}

export interface StudentBiodata {
  birthPlace: string | null
  birthDate: string | null
  gender: string | null
  religion: string | null
  familyStatus: string | null
  childOrder: number | null
  address: string | null
  phone: string | null
  previousSchool: string | null
  admittedGrade: string | null
  admittedAt: string | null
  fatherName: string | null
  motherName: string | null
  parentAddress: string | null
  fatherJob: string | null
  motherJob: string | null
  guardianName: string | null
  guardianJob: string | null
  guardianAddress: string | null
}

export const EMPTY_BIODATA: StudentBiodata = {
  birthPlace: null,
  birthDate: null,
  gender: null,
  religion: null,
  familyStatus: null,
  childOrder: null,
  address: null,
  phone: null,
  previousSchool: null,
  admittedGrade: null,
  admittedAt: null,
  fatherName: null,
  motherName: null,
  parentAddress: null,
  fatherJob: null,
  motherJob: null,
  guardianName: null,
  guardianJob: null,
  guardianAddress: null,
}

export type RekapScores = Record<string, Record<string, number>>

export interface RaporStudentInput {
  enrollmentId: string
  studentName: string
  studentNis: string
  studentNisn: string | null
  subjects: {
    subjectId: string
    name: string
    code: string | null
    scoreValue: number
    predicate: ScalePredicate
    description: string
  }[]
  absence: { sickDays: number; excusedDays: number; absentDays: number }
  achievements?: {
    name: string
    level: string | null
    rank: string | null
    field: string | null
  }[]
  cocurriculars?: {
    dimension: string
    level: string
    predicate: string
    description: string
  }[]
  rekap?: RekapScores
  biodata?: StudentBiodata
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
    description:
      'menjalankan ibadah wajib dan sunnah, seperti shalat berjamaah, infaq, dan pengajian',
  },
  {
    field: 'moralConduct',
    aspect: 'Akhlak',
    description:
      'bersikap santun dalam ucapan dan perbuatan serta disiplin menaati tata tertib madrasah',
  },
  {
    field: 'diligence',
    aspect: 'Kerajinan',
    description:
      'belajar dengan sungguh-sungguh, mengerjakan tugas dan PR tepat waktu, serta aktif di kelas',
  },
]
