import { Injectable } from '@nestjs/common'
import { IScoreSubmissionRepository } from '../../../assessment/domain/repositories/score-submission.repository.js'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import {
  IProfileLookupPort,
  type ProfileSummary,
} from '../../../platform/profile-lookup/profile-lookup.port.js'
import { IRdmAccountRepository } from '../../domain/rdm-account.repository.js'
import {
  IRdmPushRepository,
  type RdmPushRecord,
} from '../../domain/rdm-push.repository.js'
import { listRdmTargets } from '../list-rdm-targets.js'

export interface RdmPushStatusRow {
  teachingAssignmentId: string
  className: string
  subjectName: string
  teacherName: string | null
  accountVerified: boolean
  hasSnapshot: boolean
  lastPush: Pick<
    RdmPushRecord,
    'status' | 'step' | 'message' | 'batchId' | 'createdAt'
  > | null
}

@Injectable()
export class ListRdmPushStatusUseCase {
  constructor(
    private readonly academic: IAcademicLookupPort,
    private readonly pushes: IRdmPushRepository,
    private readonly submissions: IScoreSubmissionRepository,
    private readonly accounts: IRdmAccountRepository,
    private readonly profiles: IProfileLookupPort,
  ) {}

  async execute(semesterId: string): Promise<RdmPushStatusRow[]> {
    const targets = await listRdmTargets(this.pushes, this.academic, semesterId)
    const ids = targets.map((target) => target.id)
    const userIds = [
      ...new Set(
        targets
          .map((target) => target.employeeUserId)
          .filter((id): id is string => id !== null),
      ),
    ]
    const [snapshots, lastPushes, profiles, accounts] = await Promise.all([
      this.submissions.latestFor(ids),
      this.pushes.latestFor(ids),
      userIds.length
        ? this.profiles.findByUserIds(userIds)
        : Promise.resolve<ProfileSummary[]>([]),
      Promise.all(userIds.map((id) => this.accounts.findByUser(id))),
    ])
    const names = new Map(profiles.map((p) => [p.userId, p.name]))
    const verified = new Set(
      accounts
        .filter((account) => account?.verifiedAt)
        .map((account) => account!.userId),
    )
    return targets.map((target) => {
      const last = lastPushes.get(target.id)
      const userId = target.employeeUserId
      return {
        teachingAssignmentId: target.id,
        className: target.classroomName ?? target.classroomCode,
        subjectName: target.subjectName,
        teacherName: userId ? (names.get(userId) ?? null) : null,
        accountVerified: userId ? verified.has(userId) : false,
        hasSnapshot: snapshots.has(target.id),
        lastPush: last
          ? {
              status: last.status,
              step: last.step,
              message: last.message,
              batchId: last.batchId,
              createdAt: last.createdAt,
            }
          : null,
      }
    })
  }
}
