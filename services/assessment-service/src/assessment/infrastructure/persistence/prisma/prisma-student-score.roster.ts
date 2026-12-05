import { Prisma } from '../../../../generated/prisma/client.js'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type {
  BulkStudentScoreRecord,
  ItemEnrollmentScore,
  ScoreAdjustment,
  ScoreAdjustmentRecord,
  StudentScoreRosterItem,
} from '../../../domain/repositories/student-score.repository.js'

export async function buildScoreRoster(
  prisma: PrismaService,
  enrollmentLookup: IEnrollmentLookupPort,
  assessmentItemId: string,
  classroomId?: string,
  semesterId?: string,
): Promise<StudentScoreRosterItem[]> {
  const enrollments = await enrollmentLookup.search({
    classroomId,
    semesterId,
  })
  if (enrollments.length === 0) return []

  const scores = await prisma.studentScore.findMany({
    where: {
      assessmentItemId,
      deletedAt: null,
      enrollmentId: { in: enrollments.map((enrollment) => enrollment.id) },
    },
  })
  const scoreMap = new Map(scores.map((score) => [score.enrollmentId, score]))

  return enrollments
    .map((enrollment) => {
      const score = scoreMap.get(enrollment.id)
      return {
        enrollmentId: enrollment.id,
        nis: enrollment.studentNis ?? '',
        nisn: enrollment.studentNisn ?? '',
        gender: enrollment.studentGender ?? null,
        studentName: enrollment.studentName ?? '-',
        scoreId: score?.id ?? null,
        score: score?.score ?? null,
        adjustedScore: score?.adjustedScore ?? null,
        note: score?.note ?? null,
      }
    })
    .sort((a, b) => a.studentName.localeCompare(b.studentName))
}

export async function upsertScores(
  prisma: PrismaService | Prisma.TransactionClient,
  assessmentItemId: string,
  records: BulkStudentScoreRecord[],
  correctedById: string | null = null,
  insideTransaction = false,
  adjustedById: string | null = null,
): Promise<{ saved: number }> {
  if (records.length === 0) return { saved: 0 }
  const now = new Date()
  const adjustmentOf = (record: BulkStudentScoreRecord) =>
    record.adjustedScore === undefined
      ? {}
      : {
          adjustedScore: record.adjustedScore,
          adjustedById: record.adjustedScore === null ? null : adjustedById,
          adjustedAt: record.adjustedScore === null ? null : now,
        }
  const buildQueries = (client: PrismaService | Prisma.TransactionClient) =>
    records.map((record) =>
      client.studentScore.upsert({
        where: {
          enrollmentId_assessmentItemId: {
            enrollmentId: record.enrollmentId,
            assessmentItemId,
          },
        },
        update: {
          score: record.score,
          note: record.note,
          deletedAt: null,
          correctedById,
          correctedAt: correctedById ? now : null,
          ...adjustmentOf(record),
        },
        create: {
          enrollmentId: record.enrollmentId,
          assessmentItemId,
          score: record.score,
          note: record.note,
          correctedById,
          correctedAt: correctedById ? now : null,
          ...adjustmentOf(record),
        },
      }),
    )

  if (
    !insideTransaction &&
    '$transaction' in prisma &&
    typeof prisma.$transaction === 'function'
  ) {
    const results = await prisma.$transaction(buildQueries(prisma))
    return { saved: results.length }
  }
  const results = await Promise.all(buildQueries(prisma))
  return { saved: results.length }
}

export async function findScoresForItems(
  prisma: PrismaService,
  assessmentItemIds: string[],
  enrollmentIds: string[],
): Promise<ItemEnrollmentScore[]> {
  if (assessmentItemIds.length === 0 || enrollmentIds.length === 0) return []
  const rows = await prisma.studentScore.findMany({
    where: {
      assessmentItemId: { in: assessmentItemIds },
      enrollmentId: { in: enrollmentIds },
      deletedAt: null,
    },
    select: {
      assessmentItemId: true,
      enrollmentId: true,
      score: true,
      adjustedScore: true,
    },
  })
  return rows.map((row) => ({
    assessmentItemId: row.assessmentItemId,
    enrollmentId: row.enrollmentId,
    score: row.adjustedScore ?? row.score,
  }))
}

export async function listAdjustments(
  prisma: PrismaService,
  assessmentItemId: string,
  enrollmentIds: string[],
): Promise<ScoreAdjustment[]> {
  if (enrollmentIds.length === 0) return []
  const rows = await prisma.studentScore.findMany({
    where: {
      assessmentItemId,
      enrollmentId: { in: enrollmentIds },
      deletedAt: null,
    },
    select: { enrollmentId: true, score: true, adjustedScore: true },
  })
  return rows.map((row) => ({
    enrollmentId: row.enrollmentId,
    originalScore: row.score,
    adjustedScore: row.adjustedScore,
  }))
}

export async function saveAdjustments(
  prisma: PrismaService,
  assessmentItemId: string,
  records: ScoreAdjustmentRecord[],
  adjustedById: string,
): Promise<void> {
  if (records.length === 0) return
  const now = new Date()
  await prisma.$transaction(
    records.map((record) => {
      const adjustment = {
        adjustedScore: record.adjustedScore,
        adjustedById: record.adjustedScore === null ? null : adjustedById,
        adjustedAt: record.adjustedScore === null ? null : now,
      }
      return prisma.studentScore.upsert({
        where: {
          enrollmentId_assessmentItemId: {
            enrollmentId: record.enrollmentId,
            assessmentItemId,
          },
        },
        update: adjustment,
        create: {
          enrollmentId: record.enrollmentId,
          assessmentItemId,
          score: null,
          ...adjustment,
        },
      })
    }),
  )
}
