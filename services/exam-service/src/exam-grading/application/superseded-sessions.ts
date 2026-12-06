export function withoutSupersededSessions<
  T extends { studentId: string; scheduleId: string },
>(sessions: T[], originalScheduleId: string): T[] {
  const satMakeup = new Set(
    sessions
      .filter((session) => session.scheduleId !== originalScheduleId)
      .map((session) => session.studentId),
  )
  return sessions.filter(
    (session) =>
      session.scheduleId !== originalScheduleId ||
      !satMakeup.has(session.studentId),
  )
}
