import { Injectable } from '@nestjs/common'
import { Prisma } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  IScoreSubmissionRepository,
  type ScoreSubmission,
} from '../../../domain/repositories/score-submission.repository.js'

interface StoredSubmission {
  id: string
  teachingAssignmentId: string
  submittedById: string | null
  submittedAt: Date
  weights: Prisma.JsonValue
  rows: Prisma.JsonValue
}

const toSubmission = (stored: StoredSubmission): ScoreSubmission => ({
  id: stored.id,
  teachingAssignmentId: stored.teachingAssignmentId,
  submittedById: stored.submittedById,
  submittedAt: stored.submittedAt,
  weights: stored.weights as unknown as ScoreSubmission['weights'],
  rows: stored.rows as unknown as ScoreSubmission['rows'],
})

@Injectable()
export class PrismaScoreSubmissionRepository extends IScoreSubmissionRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async create(
    input: Omit<ScoreSubmission, 'id' | 'submittedAt'>,
  ): Promise<ScoreSubmission> {
    return toSubmission(
      await this.prisma.scoreSubmission.create({
        data: {
          teachingAssignmentId: input.teachingAssignmentId,
          submittedById: input.submittedById,
          weights: input.weights,
          rows: input.rows as unknown as Prisma.InputJsonValue,
        },
      }),
    )
  }

  async teachingAssignmentsFor(enrollmentId: string): Promise<string[]> {
    const containing = JSON.stringify([{ enrollmentId }])
    const rows = await this.prisma.$queryRaw<
      { teaching_assignment_id: string }[]
    >`SELECT DISTINCT "teaching_assignment_id" FROM "score_submissions" WHERE "rows" @> ${containing}::jsonb`
    return rows.map((row) => row.teaching_assignment_id)
  }

  async latestFor(
    teachingAssignmentIds: string[],
  ): Promise<Map<string, ScoreSubmission>> {
    const latest = new Map<string, ScoreSubmission>()
    if (teachingAssignmentIds.length === 0) return latest
    const rows = await this.prisma.$queryRaw<
      {
        id: string
        teaching_assignment_id: string
        submitted_by_id: string | null
        submitted_at: Date
        weights: Prisma.JsonValue
        rows: Prisma.JsonValue
      }[]
    >`SELECT DISTINCT ON ("teaching_assignment_id") "id", "teaching_assignment_id", "submitted_by_id", "submitted_at", "weights", "rows" FROM "score_submissions" WHERE "teaching_assignment_id" = ANY(${teachingAssignmentIds}::uuid[]) ORDER BY "teaching_assignment_id", "submitted_at" DESC`
    const submissions = rows.map((row) =>
      toSubmission({
        id: row.id,
        teachingAssignmentId: row.teaching_assignment_id,
        submittedById: row.submitted_by_id,
        submittedAt: row.submitted_at,
        weights: row.weights,
        rows: row.rows,
      }),
    )
    const itemIds = [
      ...new Set(
        submissions.flatMap((submission) =>
          submission.rows.map((row) => row.assessmentItemId),
        ),
      ),
    ]
    const names = new Map(
      itemIds.length === 0
        ? []
        : (
            await this.prisma.assessmentItem.findMany({
              where: { id: { in: itemIds } },
              select: { id: true, name: true },
            })
          ).map((item) => [item.id, item.name]),
    )
    for (const submission of submissions) {
      latest.set(submission.teachingAssignmentId, {
        ...submission,
        rows: submission.rows.map((row) => ({
          ...row,
          item: {
            ...row.item,
            name: names.get(row.assessmentItemId) ?? row.item.name,
          },
        })),
      })
    }
    return latest
  }
}
