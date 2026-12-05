export interface SchoolIdentityAddressParts {
  street: string
  rt: string
  rw: string
  village: string
  district: string
  city: string
  province: string
  postalCode: string
}

export interface SchoolIdentitySocialMedia {
  name: string
  baseUrl: string
  username: string
}

export interface SchoolIdentitySnapshot {
  name: string
  surname: string | null
  status: 'PRIVATE' | 'PUBLIC' | null
  typeName: string | null
  email: string | null
  phone: string | null
  website: string | null
  nsm: string | null
  npsn: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  addressParts: SchoolIdentityAddressParts | null
  socialMedias: SchoolIdentitySocialMedia[]
}

export interface AcademicSnapshotSubject {
  code: string | null
  name: string
}

export interface AcademicSnapshotSubjectGroup {
  label: string
  subjects: AcademicSnapshotSubject[]
}

export interface AcademicSnapshotGrade {
  id: string
  name: string
  level: number
  curriculumName: string | null
  subjectGroups: AcademicSnapshotSubjectGroup[]
}

export interface AcademicSnapshotExtracurricular {
  id: string
  name: string
  description: string | null
}

export interface SchoolAcademicSnapshot {
  academicYear: { name: string } | null
  curricula: string[]
  primaryCurriculumName: string | null
  classroomCount: number
  classrooms: string[]
  subjectCount: number
  grades: AcademicSnapshotGrade[]
  extracurriculars: AcademicSnapshotExtracurricular[]
}

export interface HrLeadershipMember {
  userId: string
  name: string | null
  positionName: string
}

export interface SchoolHrSnapshot {
  totalEmployees: number
  teacherCount: number
  staffCount: number
  leadership: HrLeadershipMember[]
}

export interface SchoolStudentSnapshot {
  activeStudentCount: number
  graduatedStudentCount: number
}

export interface SchoolSnapshot {
  identity: SchoolIdentitySnapshot | null
  academic: SchoolAcademicSnapshot | null
  hr: SchoolHrSnapshot | null
  student: SchoolStudentSnapshot | null
  syncedAt: string
}

export abstract class ISchoolSnapshotPort {
  abstract getSnapshot(): Promise<SchoolSnapshot>
}
