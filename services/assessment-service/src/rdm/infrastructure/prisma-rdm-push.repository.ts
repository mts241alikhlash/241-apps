import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import {
  IRdmPushRepository,
  type RdmPushRecord,
  type RdmPushRecordInput,
  type RdmPushStatus,
  type RdmPushStep,
} from '../domain/rdm-push.repository.js'

@Injectable()
export class PrismaRdmPushRepository extends IRdmPushRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async record(input: RdmPushRecordInput): Promise<void> {
    await this.prisma.rdmPush.create({ data: input })
  }

  async latestFor(
    teachingAssignmentIds: string[],
  ): Promise<Map<string, RdmPushRecord>> {
    const rows = await this.prisma.rdmPush.findMany({
      where: { teachingAssignmentId: { in: teachingAssignmentIds } },
      orderBy: { createdAt: 'desc' },
      distinct: ['teachingAssignmentId'],
    })
    return new Map(
      rows.map((row) => [
        row.teachingAssignmentId,
        {
          teachingAssignmentId: row.teachingAssignmentId,
          pushedById: row.pushedById,
          batchId: row.batchId,
          status: row.status as RdmPushStatus,
          step: row.step as RdmPushStep | null,
          message: row.message ?? '',
          written: row.written,
          createdAt: row.createdAt,
        },
      ]),
    )
  }

  async candidateTeachingAssignmentIds(): Promise<string[]> {
    const rows = await this.prisma.assessmentItem.findMany({
      where: { deletedAt: null },
      distinct: ['teachingAssignmentId'],
      select: { teachingAssignmentId: true },
    })
    return rows.map((row) => row.teachingAssignmentId)
  }
}
