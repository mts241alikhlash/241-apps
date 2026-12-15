export const studentScoreQueryKeys = {
  all: ['assessment', 'student-scores'] as const,
  roster: (assessmentItemId: string) =>
    [...studentScoreQueryKeys.all, 'roster', assessmentItemId] as const,
}
