export const DEFAULT_SUBJECT_GROUP_LABEL = 'Umum & Utama'

export interface RawActiveAcademicYear {
  id: string
  name: string
}

export interface RawActiveCurriculum {
  id: string
  name: string
}

export interface RawActiveSubject {
  id: string
  code: string | null
  name: string
  deletedAt?: Date | null
}

export interface RawCurriculumSubject {
  subjectId: string
  deletedAt?: Date | null
  subject: RawActiveSubject
}

export interface RawGradeCurriculum {
  id: string
  name: string
  isActive: boolean
  deletedAt: Date | null
  curriculumSubjects: RawCurriculumSubject[]
}

export interface RawGradeAcademicYear {
  grade: {
    id: string
    name: string
    level: number
  }
  curriculum: RawGradeCurriculum | null
}

export interface RawGradeSubjectLayout {
  gradeId: string
  subjectId: string
  parentLabel: string | null
  sortOrder: number
}

export interface RawActiveClassroom {
  id: string
  code: string
  name: string | null
  gradeLevel: number
  gradeName: string
}

export interface RawActiveExtracurricular {
  id: string
  name: string
  description: string | null
}

export interface RawAcademicPublicSummary {
  academicYear: RawActiveAcademicYear | null
  activeCurricula: RawActiveCurriculum[]
  gradeAcademicYears: RawGradeAcademicYear[]
  gradeSubjectLayouts: RawGradeSubjectLayout[]
  activeSubjects: RawActiveSubject[]
  classrooms: RawActiveClassroom[]
  extracurriculars: RawActiveExtracurricular[]
}

export interface AcademicPublicYear {
  name: string
}

export interface AcademicPublicSubject {
  code: string | null
  name: string
}

export interface AcademicPublicSubjectGroup {
  label: string
  subjects: AcademicPublicSubject[]
}

export interface AcademicPublicGrade {
  id: string
  name: string
  level: number
  curriculumName: string | null
  subjectGroups: AcademicPublicSubjectGroup[]
}

export interface AcademicPublicExtracurricular {
  id: string
  name: string
  description: string | null
}

export interface AcademicPublicSummary {
  academicYear: AcademicPublicYear | null
  curricula: string[]
  primaryCurriculumName: string | null
  classroomCount: number
  classrooms: string[]
  subjectCount: number
  grades: AcademicPublicGrade[]
  extracurriculars: AcademicPublicExtracurricular[]
}

export abstract class IAcademicPublicSummaryPort {
  abstract getRawSummary(): Promise<RawAcademicPublicSummary>
}
