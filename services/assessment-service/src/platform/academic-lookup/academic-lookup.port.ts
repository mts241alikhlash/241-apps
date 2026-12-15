export interface PassingScoreQuery {
  gradeId: string
  academicYearId: string
  subjectId: string
}

export interface ResolvedPassingScore extends PassingScoreQuery {
  passingScore: number
}

export interface AcademicSettingSummary {
  defaultPassingScore: number | null
  weeklyHolidays: number[]
  schoolName: string | null
  schoolAddress: string | null
}

export interface SemesterSummary {
  id: string
  typeName: string | null
  academicYearName: string | null
}

export interface ClassroomSummary {
  id: string
  code: string | null
  name: string | null
  gradeId?: string | null
  gradeLevel?: number | null
  gradeName?: string | null
}

export interface ActiveSemester {
  id: string
  academicYearId: string
  typeName: string | null
}

export interface TeachingAssignmentDetail {
  id: string
  employeeId: string
  classroomId: string
  subjectId: string
  semesterId: string
  subjectCode: string | null
  subjectName: string
  classroomCode: string
  classroomName: string | null
  classroomGradeId: string
  classroomAcademicYearId: string
  passingScore: number | null

  employeeUserId: string | null
}

export interface TeachingLoad {
  classroomCount: number
  subjectCount: number
}

export interface SupervisedClassroom {
  id: string
  code: string
  name: string | null
  gradeId: string | null
  gradeName: string | null
  gradeLevel: number | null
}

export interface HomeroomSupervisor {
  employeeId: string
  userId: string
}

export interface ScheduleRef {
  id: string
  teachingAssignmentId: string
  timeSlotId: string
}

export interface TimetableLesson {
  id: string
  startTime: string
  endTime: string
  order: number
  subjectName: string
  classroomCode: string
  classroomGradeName: string | null
  employeeUserId: string | null
  room: string | null
}

export interface StudentAchievement {
  enrollmentId: string
  name: string
  fieldName: string | null
  levelName: string | null
  rank: string | null
}

export interface SubjectNameRef {
  id: string
  name: string
}

export interface SubjectPlacementRef {
  subjectId: string
  parentLabel: string | null
  sortOrder: number
}

export interface ExtracurricularRoster {
  id: string
  name: string
  supervisorEmployeeId: string | null
  enrollmentIds: string[]
}

export abstract class IAcademicLookupPort {
  abstract listExtracurricularRosters(
    semesterId: string,
  ): Promise<ExtracurricularRoster[]>
  abstract findSetting(): Promise<AcademicSettingSummary | null>
  abstract findPassingScores(
    queries: PassingScoreQuery[],
  ): Promise<ResolvedPassingScore[]>
  abstract teachingAssignmentExists(id: string): Promise<boolean>
  abstract teachingAssignmentBelongsTo(
    id: string,
    employeeId: string,
  ): Promise<boolean>
  abstract listTeachingAssignments(
    ids: string[],
  ): Promise<TeachingAssignmentDetail[]>
  abstract listSchedules(ids: string[]): Promise<ScheduleRef[]>
  abstract findTeachingAssignmentId(
    classroomId: string,
    subjectId: string,
    semesterId: string,
  ): Promise<string | null>
  abstract listTeachingAssignmentsByEmployee(
    employeeId: string,
    semesterId: string,
  ): Promise<TeachingAssignmentDetail[]>
  abstract listTeachingAssignmentsByClassroom(
    classroomId: string,
    semesterId: string,
  ): Promise<TeachingAssignmentDetail[]>
  abstract summarizeTeachingLoad(
    employeeId: string,
    semesterId: string,
  ): Promise<TeachingLoad>
  abstract supervisesClassroom(
    employeeId: string,
    classroomId: string,
    semesterId: string,
  ): Promise<boolean>
  abstract findHomeroomSupervisor(
    classroomId: string,
    semesterId: string,
  ): Promise<HomeroomSupervisor | null>
  abstract listSupervisedClassrooms(
    employeeId: string,
    semesterId: string,
  ): Promise<SupervisedClassroom[]>
  abstract listSemesterClassrooms(
    semesterId: string,
  ): Promise<SupervisedClassroom[]>
  abstract listLessons(
    scope: { classroomId?: string; employeeId?: string },
    day: string,
  ): Promise<TimetableLesson[]>
  abstract findActiveAcademicYearId(): Promise<string | null>
  abstract findActiveSemester(): Promise<ActiveSemester | null>
  abstract findSemester(id: string): Promise<SemesterSummary | null>
  abstract findClassroom(id: string): Promise<ClassroomSummary | null>
  abstract listClassrooms(ids: string[]): Promise<ClassroomSummary[]>
  abstract listSubjectLayout(gradeId: string): Promise<SubjectPlacementRef[]>
  abstract listSubjects(ids: string[]): Promise<SubjectNameRef[]>
  abstract listAchievements(
    semesterId: string,
    enrollmentIds: string[],
  ): Promise<StudentAchievement[]>
  abstract listSemesters(ids: string[]): Promise<SemesterSummary[]>
}
