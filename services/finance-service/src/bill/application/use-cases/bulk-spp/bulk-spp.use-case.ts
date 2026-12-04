import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import { IFeeConfigRepository } from '../../../../fee-config/domain/repositories/fee-config.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import {
  formatWibDate,
  toWibDate,
} from '../../../../shared/domain/date.policy.js'
import { assertPositiveCents } from '../../../../shared/domain/money.policy.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import { IBillRepository } from '../../../domain/repositories/bill.repository.js'
import { BillIssuanceService } from '../../services/bill-issuance.service.js'

export interface BulkSppInput {
  feeTypeId: string
  academicYearId: string
  semesterId?: string | null
  periodYear: number
  periodMonth: number
  issueDate?: Date
  dueDate?: Date | null
  gradeId?: string
  classroomId?: string
  userIds?: readonly string[]
  note?: string | null
  actorId: string
}

export interface BulkSppResult {
  createdCount: number
  skippedCount: number
  bills: StudentBillRecord[]
}

interface TargetStudent {
  studentId: string
  userId: string
  nis: string
  fullName: string
}

@Injectable()
export class BulkSppUseCase {
  private readonly logger = new Logger(BulkSppUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly feeConfigs: IFeeConfigRepository,
    private readonly studentLookup: IStudentLookupPort,
    private readonly bills: IBillRepository,
    private readonly issuance: BillIssuanceService,
    private readonly auditLog: IAuditLogPort,
    private readonly config: ConfigService,
  ) {}

  async execute(input: BulkSppInput): Promise<BulkSppResult> {
    if (input.periodMonth < 1 || input.periodMonth > 12) {
      throw new BadRequestException('periodMonth must be between 1 and 12')
    }
    if (input.userIds?.length === 0) {
      throw new BadRequestException('userIds cannot be empty')
    }

    const feeType = await this.feeConfigs.findFeeTypeById(input.feeTypeId)
    if (!feeType) {
      throw new NotFoundException('Fee type not found')
    }
    if (!feeType.isActive) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        `Fee type ${feeType.code} is inactive`,
      )
    }
    if (feeType.billingCycle !== 'MONTHLY') {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        'Bulk SPP requires a MONTHLY fee type',
      )
    }
    assertPositiveCents(feeType.defaultAmountCents, 'defaultAmount')

    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const issueDate = input.issueDate ?? toWibDate(new Date(), timeZone)

    const [targets, concessions] = await Promise.all([
      this.resolveTargets(input),
      this.feeConfigs.listConcessions({
        feeTypeId: feeType.id,
        isActive: true,
      }),
    ])

    if (targets.length === 0) {
      return { createdCount: 0, skippedCount: 0, bills: [] }
    }

    const alreadyBilled = await this.bills.findMonthlyBilledPayerUserIds({
      feeTypeId: feeType.id,
      periodYear: input.periodYear,
      periodMonth: input.periodMonth,
      payerUserIds: targets.map((t) => t.userId),
    })

    const candidates = targets.filter((t) => !alreadyBilled.has(t.userId))
    let skippedCount = targets.length - candidates.length
    const createdBills: StudentBillRecord[] = []
    const itemDescription = `${feeType.name} (${String(input.periodMonth).padStart(2, '0')}/${input.periodYear})`
    const note = input.note?.trim() || null

    for (const target of candidates) {
      try {
        const created = await this.ledger.withTransaction(async (tx) => {
          await this.bills.acquireMonthlyLock(
            {
              payerUserId: target.userId,
              feeTypeId: feeType.id,
              periodYear: input.periodYear,
              periodMonth: input.periodMonth,
            },
            tx,
          )
          const billedInTx = await this.bills.findMonthlyBilledPayerUserIds(
            {
              feeTypeId: feeType.id,
              periodYear: input.periodYear,
              periodMonth: input.periodMonth,
              payerUserIds: [target.userId],
            },
            tx,
          )
          if (billedInTx.has(target.userId)) {
            return null
          }

          return this.issuance.issueInTx(tx, {
            payerUserId: target.userId,
            payerKind: 'STUDENT',
            payerNameSnapshot: target.fullName,
            payerCodeSnapshot: target.nis,
            admissionApplicationId: null,
            studentId: target.studentId,
            academicYearId: input.academicYearId,
            semesterId: input.semesterId ?? null,
            periodYear: input.periodYear,
            periodMonth: input.periodMonth,
            issueDate,
            dueDate: input.dueDate ?? null,
            isOpeningBalance: false,
            feePackageId: null,
            maxInstallmentSemesters: null,
            note,
            actorId: input.actorId,
            items: [
              {
                feeTypeId: feeType.id,
                fundId: feeType.fundId,
                categoryId: feeType.categoryId,
                receivableCoaId: feeType.receivableCoaId,
                revenueCoaId: feeType.revenueCoaId,
                description: itemDescription,
                amountCents: feeType.defaultAmountCents,
              },
            ],
            concessions,
          })
        })

        if (created) {
          createdBills.push(created)
        } else {
          skippedCount += 1
        }
      } catch (error: unknown) {
        if (error instanceof ConflictException && !('code' in error)) {
          skippedCount += 1
          continue
        }
        throw error
      }
    }

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-bills.bulk-spp',
      resource: 'finance-bills',
      metadata: {
        feeTypeId: feeType.id,
        academicYearId: input.academicYearId,
        semesterId: input.semesterId ?? null,
        periodYear: input.periodYear,
        periodMonth: input.periodMonth,
        issueDate: formatWibDate(issueDate),
        createdCount: createdBills.length,
        skippedCount,
      },
    })

    return {
      createdCount: createdBills.length,
      skippedCount,
      bills: createdBills,
    }
  }

  private async resolveTargets(input: BulkSppInput): Promise<TargetStudent[]> {
    const byUserId = new Map<string, TargetStudent>()
    const explicitUserIds = input.userIds ? new Set(input.userIds) : null

    if (input.classroomId && input.semesterId) {
      const enrollments = await this.studentLookup.searchEnrollments({
        classroomId: input.classroomId,
        semesterId: input.semesterId,
        limit: 2000,
      })
      for (const enrollment of enrollments) {
        if (
          !enrollment.studentUserId ||
          (enrollment.status !== null && enrollment.status !== 'ACTIVE')
        ) {
          continue
        }
        if (explicitUserIds && !explicitUserIds.has(enrollment.studentUserId)) {
          continue
        }
        const nis = enrollment.studentNis ?? ''
        byUserId.set(enrollment.studentUserId, {
          studentId: enrollment.studentId,
          userId: enrollment.studentUserId,
          nis,
          fullName:
            enrollment.studentName?.trim() || nis || enrollment.studentId,
        })
      }
      return [...byUserId.values()]
    }

    if (input.classroomId || input.gradeId || !explicitUserIds) {
      const students = await this.studentLookup.searchStudents({
        status: 'ACTIVE',
        gradeId: input.gradeId,
        classroomId: input.classroomId,
        limit: 1000,
      })
      for (const student of students) {
        if (explicitUserIds && !explicitUserIds.has(student.userId)) {
          continue
        }
        byUserId.set(student.userId, {
          studentId: student.id,
          userId: student.userId,
          nis: student.nis,
          fullName: student.fullName?.trim() || student.nis,
        })
      }
      return [...byUserId.values()]
    }

    const uniqueUserIds = [...explicitUserIds]
    const studentIds = await Promise.all(
      uniqueUserIds.map(async (userId) => {
        const studentId = await this.studentLookup.findStudentIdByUserId(userId)
        if (!studentId) {
          throw new NotFoundException(`Student not found for userId ${userId}`)
        }
        return studentId
      }),
    )
    const students = await this.studentLookup.listByIds(studentIds)
    const studentsByUserId = new Map(students.map((s) => [s.userId, s]))
    for (const userId of uniqueUserIds) {
      const student = studentsByUserId.get(userId)
      if (!student) {
        throw new NotFoundException(`Student not found for userId ${userId}`)
      }
      byUserId.set(student.userId, {
        studentId: student.id,
        userId: student.userId,
        nis: student.nis,
        fullName: student.fullName?.trim() || student.nis,
      })
    }
    return [...byUserId.values()]
  }
}
