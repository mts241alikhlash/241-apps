import { randomUUID } from 'node:crypto'
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { ApiConflictException } from '../../../../core/filters/api-exception.js'
import { periodLockKey } from '../../../../shared/domain/lock-keys.policy.js'
import type { FiscalPeriod } from '../../../domain/entities/fiscal-period.entity.js'
import {
  type CloseFiscalPeriodRepoInput,
  IFiscalPeriodRepository,
  type ReopenFiscalPeriodRepoInput,
} from '../../../domain/repositories/fiscal-period.repository.js'

@Injectable()
export class PrismaFiscalPeriodRepository extends IFiscalPeriodRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findAll(year?: number): Promise<FiscalPeriod[]> {
    return this.prisma.fiscalPeriod.findMany({
      where: year === undefined ? undefined : { year },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    })
  }

  async close(input: CloseFiscalPeriodRepoInput): Promise<FiscalPeriod> {
    return this.prisma.$transaction(async (tx) => {
      const lockKey = periodLockKey(input.year, input.month)
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`

      const existing = await tx.fiscalPeriod.findUnique({
        where: { year_month: { year: input.year, month: input.month } },
      })
      if (existing?.status === 'CLOSED') {
        throw new ApiConflictException(
          'PERIOD_CLOSED',
          `Fiscal period ${input.year}-${String(input.month).padStart(2, '0')} is already closed`,
        )
      }

      const monthStart = new Date(Date.UTC(input.year, input.month - 1, 1))
      const nextMonthStart = new Date(Date.UTC(input.year, input.month, 1))
      const pendingCount = await tx.cashTransaction.count({
        where: {
          status: 'PENDING_APPROVAL',
          transactionDate: { gte: monthStart, lt: nextMonthStart },
        },
      })
      if (pendingCount > 0) {
        throw new ApiConflictException(
          'PENDING_APPROVAL_EXISTS',
          'Cannot close fiscal period while pending approval cash transactions exist',
        )
      }

      const now = new Date()
      if (existing) {
        return tx.fiscalPeriod.update({
          where: { id: existing.id },
          data: {
            status: 'CLOSED',
            closedBy: input.actorId,
            closedAt: now,
          },
        })
      }

      return tx.fiscalPeriod.create({
        data: {
          id: randomUUID(),
          year: input.year,
          month: input.month,
          status: 'CLOSED',
          closedBy: input.actorId,
          closedAt: now,
        },
      })
    })
  }

  async reopen(input: ReopenFiscalPeriodRepoInput): Promise<FiscalPeriod> {
    return this.prisma.$transaction(async (tx) => {
      const lockKey = periodLockKey(input.year, input.month)
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`

      const existing = await tx.fiscalPeriod.findUnique({
        where: { year_month: { year: input.year, month: input.month } },
      })
      if (!existing) {
        throw new NotFoundException('Fiscal period not found')
      }
      if (existing.status === 'OPEN') {
        throw new ConflictException('Fiscal period is already open')
      }

      return tx.fiscalPeriod.update({
        where: { id: existing.id },
        data: {
          status: 'OPEN',
          reopenReason: input.reopenReason,
          reopenedBy: input.actorId,
          reopenedAt: new Date(),
        },
      })
    })
  }
}
