import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { schoolYearMonth } from '@mts241alikhlash/nest-core/time'
import { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import { IBudgetSummaryPort } from '../../../../budget/domain/repositories/budget-summary.port.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import {
  type ClassroomRef,
  IAcademicLookupPort,
  type SemesterRef,
} from '../../../../platform/academic-lookup/academic-lookup.port.js'
import {
  IStudentLookupPort,
  type StudentLookupRef,
} from '../../../../platform/student-lookup/student-lookup.port.js'
import { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import {
  formatWibDate,
  toWibDate,
} from '../../../../shared/domain/date.policy.js'
import { sumCents } from '../../../../shared/domain/money.policy.js'
import type { DashboardSummary } from '../../../domain/entities/dashboard.entity.js'
import {
  buildActivityRecapsByClass,
  computeDailyReceipts,
  splitActiveAndAlumniReceivables,
} from '../../../domain/policies/dashboard-analytics.policy.js'
import {
  buildMonthlySeries,
  buildMonthWindow,
  buildYearMonthWindow,
  monthSlotToRange,
} from '../../../domain/policies/dashboard-months.policy.js'
import { IDashboardQueryRepository } from '../../../domain/repositories/dashboard-query.repository.js'

export interface GetDashboardInput {
  year?: number
  months?: number
  date?: Date
  academicYearId?: string
}

const DEFAULT_MONTHS = 12
const LOOKUP_LIMIT = 1000

function pickTargetSemester(
  semesters: readonly SemesterRef[],
  resolvedAcademicYearId: string | null,
): SemesterRef | null {
  const scoped = resolvedAcademicYearId
    ? semesters.filter((s) => s.academicYearId === resolvedAcademicYearId)
    : semesters
  if (scoped.length === 0) return null
  const active = scoped.find((s) => s.isActive)
  if (active) return active
  return [...scoped].sort((a, b) => b.sequence - a.sequence)[0] ?? null
}

@Injectable()
export class GetDashboardUseCase {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly ledger: ILedgerPort,
    private readonly dashboardQueries: IDashboardQueryRepository,
    private readonly billReads: IBillReadPort,
    private readonly savings: ISavingsRepository,
    private readonly budgetSummary: IBudgetSummaryPort,
    private readonly academicLookup: IAcademicLookupPort,
    private readonly studentLookup: IStudentLookupPort,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetDashboardInput): Promise<DashboardSummary> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const now = new Date()
    const todayWib = toWibDate(now, timeZone)
    const targetDailyDate = input.date ?? todayWib
    const slots =
      input.year !== undefined
        ? buildYearMonthWindow(input.year)
        : (() => {
            const current = schoolYearMonth(now, timeZone)
            return buildMonthWindow(
              current.year,
              current.month,
              input.months ?? DEFAULT_MONTHS,
            )
          })()
    const { fromDate, toExclusiveDate } = monthSlotToRange(slots)

    const resolvedAcademicYearId = await this.resolveAcademicYearId(
      input.academicYearId,
    )

    const [
      cashAccountRows,
      fundRows,
      pendingApprovalCount,
      flowRows,
      receivables,
      totalSavingsLiabilityCents,
      budgetSummary,
      dailyReceiptSources,
      openReceivableRows,
      billItemRecapRows,
      directory,
    ] = await Promise.all([
      this.cashAccounts.findAll(),
      this.funds.findAll(),
      this.dashboardQueries.getPendingApprovalCount(),
      this.dashboardQueries.getMonthlyCashFlows(fromDate, toExclusiveDate),
      this.billReads.getReceivablesSummary(todayWib),
      this.savings.sumTotalLiability(),
      this.budgetSummary.getActiveSummary(todayWib),
      this.dashboardQueries.getDailyReceiptSources(targetDailyDate),
      this.dashboardQueries.getOpenReceivablesByPayer(),
      this.dashboardQueries.getBillItemRecapRows(
        resolvedAcademicYearId ?? undefined,
      ),
      this.loadDirectoryFailSoft(resolvedAcademicYearId),
    ])

    const snapshot = await this.ledger.getBalancesSnapshot(
      cashAccountRows.map((account) => account.id),
      fundRows.map((fund) => fund.id),
    )

    const cashAccounts = cashAccountRows.map((account) => ({
      id: account.id,
      code: account.code,
      name: account.name,
      type: account.type,
      isDefault: account.isDefault,
      isActive: account.isActive,
      balanceCents: snapshot.cashAccountBalances.get(account.id) ?? 0n,
    }))

    const funds = fundRows.map((fund) => ({
      id: fund.id,
      code: fund.code,
      name: fund.name,
      restriction: fund.restriction,
      kind: fund.kind,
      isActive: fund.isActive,
      cashBalanceCents: snapshot.fundCashBalances.get(fund.id) ?? 0n,
    }))

    const dailyReceipts = computeDailyReceipts(
      formatWibDate(targetDailyDate),
      dailyReceiptSources,
    )

    const receivablesSplit = splitActiveAndAlumniReceivables(
      openReceivableRows,
      directory.studentsByUserId,
      receivables.totalReceivablesCents,
    )

    const activityRecapsByClass = buildActivityRecapsByClass(
      billItemRecapRows,
      directory.studentsByUserId,
      directory.classroomByUserId,
    )

    return {
      totalCashBalanceCents: sumCents(
        cashAccounts.map((account) => account.balanceCents),
      ),
      totalFundCashBalanceCents: sumCents(
        funds.map((fund) => fund.cashBalanceCents),
      ),
      pendingApprovalCount,
      totalReceivablesCents: receivables.totalReceivablesCents,
      overdueReceivablesCents: receivables.overdueReceivablesCents,
      activeStudentReceivablesCents:
        receivablesSplit.activeStudentReceivablesCents,
      alumniReceivablesCents: receivablesSplit.alumniReceivablesCents,
      alumniReceivableCount: receivablesSplit.alumniReceivableCount,
      resolvedAcademicYearId,
      totalSavingsLiabilityCents,
      activeBudgetAbsorptionPercent:
        budgetSummary.activeBudgetAbsorptionPercent,
      overBudgetCategoriesCount: budgetSummary.overBudgetCategoriesCount,
      dailyReceipts,
      activityRecapsByClass,
      cashAccounts,
      funds,
      monthlySeries: buildMonthlySeries(slots, flowRows),
    }
  }

  private async resolveAcademicYearId(
    requested?: string,
  ): Promise<string | null> {
    if (requested?.toUpperCase() === 'ALL') return null
    if (requested) return requested
    try {
      const active = await this.academicLookup.activeAcademicYear()
      return active?.id ?? null
    } catch {
      return null
    }
  }

  private async loadDirectoryFailSoft(
    resolvedAcademicYearId: string | null,
  ): Promise<{
    studentsByUserId: Map<string, StudentLookupRef>
    classroomByUserId: Map<string, ClassroomRef>
  }> {
    const studentsByUserId = new Map<string, StudentLookupRef>()
    const studentsById = new Map<string, StudentLookupRef>()
    const classroomByUserId = new Map<string, ClassroomRef>()

    const [studentsResult, alumniResult, semestersResult, classroomsResult] =
      await Promise.allSettled([
        this.studentLookup.searchStudents({ limit: LOOKUP_LIMIT }),
        this.studentLookup.searchStudents({
          status: 'GRADUATED',
          limit: LOOKUP_LIMIT,
        }),
        this.academicLookup.listSemesters(),
        this.academicLookup.listClassrooms(
          resolvedAcademicYearId
            ? { academicYearId: resolvedAcademicYearId }
            : undefined,
        ),
      ])

    if (studentsResult.status === 'fulfilled') {
      for (const student of studentsResult.value) {
        studentsByUserId.set(student.userId, student)
        studentsById.set(student.id, student)
      }
    }

    if (alumniResult.status === 'fulfilled') {
      for (const alumnus of alumniResult.value) {
        studentsByUserId.set(alumnus.userId, alumnus)
        studentsById.set(alumnus.id, alumnus)
      }
    }

    const classroomsById = new Map<string, ClassroomRef>()
    if (classroomsResult.status === 'fulfilled') {
      for (const classroom of classroomsResult.value) {
        classroomsById.set(classroom.id, classroom)
      }
    }

    const semesters =
      semestersResult.status === 'fulfilled' ? semestersResult.value : []
    const targetSemester = pickTargetSemester(semesters, resolvedAcademicYearId)

    if (targetSemester && classroomsById.size > 0) {
      try {
        const enrollments = await this.studentLookup.searchEnrollments({
          semesterId: targetSemester.id,
          limit: LOOKUP_LIMIT,
        })
        for (const enrollment of enrollments) {
          if (enrollment.status && enrollment.status !== 'ACTIVE') continue
          const classroom = classroomsById.get(enrollment.classroomId)
          if (!classroom) continue
          const userId =
            enrollment.studentUserId ??
            studentsById.get(enrollment.studentId)?.userId ??
            null
          if (userId && !classroomByUserId.has(userId)) {
            classroomByUserId.set(userId, classroom)
          }
        }
      } catch {
        return { studentsByUserId, classroomByUserId }
      }
    }

    return { studentsByUserId, classroomByUserId }
  }
}
