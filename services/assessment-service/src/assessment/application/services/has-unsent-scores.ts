import type { ReportCardScoreRow } from '../../domain/repositories/student-score.repository.js'
import type { ScoreSubmission } from '../../domain/repositories/score-submission.repository.js'
import { toSubmittedRows } from '../../infrastructure/persistence/prisma/submission-rows.js'

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`,
      )
      .join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

const rowKey = (row: { enrollmentId: string; assessmentItemId: string }) =>
  `${row.enrollmentId}:${row.assessmentItemId}`

export function hasUnsentScores(
  live: ReportCardScoreRow[],
  submission: ScoreSubmission | undefined,
  listed: Set<string>,
): boolean {
  if (!submission) return live.length > 0
  const sortRows = <
    T extends { enrollmentId: string; assessmentItemId: string },
  >(
    rows: T[],
  ) => [...rows].sort((a, b) => rowKey(a).localeCompare(rowKey(b)))
  const sortWeights = (weights: { type: string; weight: number }[]) =>
    [...weights].sort((a, b) => a.type.localeCompare(b.type))
  const liveWeights =
    live[0]?.assessmentItem.teachingAssignment.assessmentWeights ??
    submission.weights
  return (
    canonical(sortRows(toSubmittedRows(live))) !==
      canonical(
        sortRows(submission.rows.filter((row) => listed.has(row.enrollmentId))),
      ) ||
    canonical(sortWeights(liveWeights)) !==
      canonical(sortWeights(submission.weights))
  )
}
