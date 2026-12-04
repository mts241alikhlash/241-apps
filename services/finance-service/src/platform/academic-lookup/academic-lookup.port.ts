export interface AcademicYearRef {
  id: string
  name: string
}

export interface SemesterRef {
  id: string
  academicYearId: string
  academicYearName: string | null
  typeId: string | null
  typeName: string | null
  isActive: boolean
  startDate: string | null
  endDate: string | null
  sequence: number
}

export interface GradeRef {
  id: string
  level: number
  name: string | null
}

export interface ClassroomListQuery {
  academicYearId?: string
  gradeId?: string
}

export interface ClassroomRef {
  id: string
  code: string
  name: string | null
  gradeId: string
  academicYearId: string
  capacity: number
  gradeLevel: number | null
  gradeName: string | null
}

export abstract class IAcademicLookupPort {
  abstract activeAcademicYear(): Promise<AcademicYearRef | null>
  abstract listAcademicYears(): Promise<AcademicYearRef[]>
  abstract listSemesters(): Promise<SemesterRef[]>
  abstract listGrades(): Promise<GradeRef[]>
  abstract listClassrooms(query?: ClassroomListQuery): Promise<ClassroomRef[]>
}
