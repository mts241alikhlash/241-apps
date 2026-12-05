import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type {
  BudgetPlanRecord,
  CashRealizationAggregateRow,
} from '../../../domain/entities/budget.entity.js'
import {
  type CreateBudgetPlanRepoInput,
  IBudgetPlanRepository,
  type ListBudgetPlansFilter,
  type UpdateBudgetPlanRepoInput,
} from '../../../domain/repositories/budget-plan.repository.js'
import {
  findAllBudgetPlans,
  findBudgetPlanById,
  findMaxVersionForAcademicYear,
} from './prisma-budget-plan.reader.js'
import {
  approveBudgetPlanRecord,
  insertBudgetPlanDraft,
  lockBudgetAcademicYear,
  supersedeApprovedBudgetPlans,
  updateBudgetPlanDraft,
} from './prisma-budget-plan.writer.js'
import { readCashRealizationFromPrisma } from './prisma-budget-realization.reader.js'

@Injectable()
export class PrismaBudgetPlanRepository extends IBudgetPlanRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async withTransaction<T>(fn: (tx: LedgerTx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((client) =>
      fn(client as unknown as LedgerTx),
    )
  }

  async acquireAcademicYearLock(
    academicYearId: string,
    tx: LedgerTx,
  ): Promise<void> {
    await lockBudgetAcademicYear(
      tx as unknown as Prisma.TransactionClient,
      academicYearId,
    )
  }

  async findAll(filter?: ListBudgetPlansFilter): Promise<BudgetPlanRecord[]> {
    return findAllBudgetPlans(this.prisma, filter)
  }

  async findById(id: string, tx?: LedgerTx): Promise<BudgetPlanRecord | null> {
    return findBudgetPlanById(this.client(tx), id)
  }

  async findMaxVersionByAcademicYear(
    academicYearId: string,
    tx: LedgerTx,
  ): Promise<number> {
    return findMaxVersionForAcademicYear(
      tx as unknown as Prisma.TransactionClient,
      academicYearId,
    )
  }

  async createDraft(
    input: CreateBudgetPlanRepoInput,
    tx: LedgerTx,
  ): Promise<BudgetPlanRecord> {
    return insertBudgetPlanDraft(
      tx as unknown as Prisma.TransactionClient,
      input,
    )
  }

  async updateDraft(
    id: string,
    input: UpdateBudgetPlanRepoInput,
    tx: LedgerTx,
  ): Promise<BudgetPlanRecord> {
    return updateBudgetPlanDraft(
      tx as unknown as Prisma.TransactionClient,
      id,
      input,
    )
  }

  async supersedeApprovedForYear(
    academicYearId: string,
    tx: LedgerTx,
  ): Promise<void> {
    await supersedeApprovedBudgetPlans(
      tx as unknown as Prisma.TransactionClient,
      academicYearId,
    )
  }

  async markApproved(
    id: string,
    approvedBy: string,
    approvedAt: Date,
    tx: LedgerTx,
  ): Promise<BudgetPlanRecord> {
    return approveBudgetPlanRecord(
      tx as unknown as Prisma.TransactionClient,
      id,
      approvedBy,
      approvedAt,
    )
  }

  async readCashRealization(
    startDate: Date,
    endDate: Date,
    tx?: LedgerTx,
  ): Promise<CashRealizationAggregateRow[]> {
    return readCashRealizationFromPrisma(this.client(tx), startDate, endDate)
  }

  private client(tx?: LedgerTx): PrismaService | Prisma.TransactionClient {
    return (
      (tx as unknown as Prisma.TransactionClient | undefined) ?? this.prisma
    )
  }
}
