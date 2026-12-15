export const finalScoreKeys = {
  all: ['final-scores'] as const,
  classrooms: (semesterId: string) =>
    ['final-scores', 'classrooms', semesterId] as const,
  classroom: (classroomId: string, semesterId: string) =>
    ['final-scores', 'classroom', classroomId, semesterId] as const,
}
