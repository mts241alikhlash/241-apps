export const raporKeys = {
  all: ['rapor'] as const,
  printStudents: (classroomId: string, semesterId: string) =>
    ['rapor', 'print-students', classroomId, semesterId] as const,
}
