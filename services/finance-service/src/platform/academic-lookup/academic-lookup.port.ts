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

export abstract class IAcademicLookupPort {
  abstract activeAcademicYear(): Promise<AcademicYearRef | null>
  abstract listAcademicYears(): Promise<AcademicYearRef[]>
  abstract listSemesters(): Promise<SemesterRef[]>
}
