export interface StudentDirectoryItem {
  id: string
  userId: string
  nis: string
  nisn: string
  activeClassroomId: string | null
}

export abstract class IStudentDirectoryPort {
  abstract listActiveStudents(): Promise<StudentDirectoryItem[]>
}
