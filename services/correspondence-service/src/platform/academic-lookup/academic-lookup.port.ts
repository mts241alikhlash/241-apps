export interface AcademicYearReadModel {
  id: string
  name: string
}

export interface ClassroomReadModel {
  id: string
  code: string
  name: string | null
  gradeLevel: number | null
  gradeName: string | null
}

export abstract class IAcademicLookupPort {
  abstract getActiveAcademicYear(): Promise<AcademicYearReadModel | null>
  abstract listClassroomsByAcademicYear(
    academicYearId: string,
  ): Promise<ClassroomReadModel[]>
}
