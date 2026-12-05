import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../../core/database/prisma.service.js'
import {
  IAdmissionPaymentQueueRepository,
  type EligibleApplicationRow,
  type InternalPaymentRow,
  type InternalPaymentsQuery,
  type PaymentQueueQuery,
  type PaymentQueueResult,
} from '../../../domain/repositories/admission-payment-queue-repository.js'
import {
  INTERNAL_SELECT,
  ROW_SELECT,
  toQueueRow,
} from './prisma-admission-payment-queue.includes.js'
import {
  ELIGIBLE_STATUSES,
  buildInternalPaymentsWhere,
  buildQueueScope,
  textFilter,
} from './prisma-admission-payment-queue.where.js'

@Injectable()
export class PrismaAdmissionPaymentQueueRepository extends IAdmissionPaymentQueueRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findQueue(query: PaymentQueueQuery): Promise<PaymentQueueResult> {
    const scope = buildQueueScope(query)
    const where = { ...scope, status: query.status }

    const [records, total, grouped] = await Promise.all([
      this.prisma.admissionPayment.findMany({
        where,
        orderBy: { updatedAt: query.status === 'PENDING' ? 'asc' : 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: ROW_SELECT,
      }),
      this.prisma.admissionPayment.count({ where }),
      this.prisma.admissionPayment.groupBy({
        by: ['status'],
        where: scope,
        _count: { _all: true },
      }),
    ])

    const countOf = (status: string) =>
      grouped.find((group) => group.status === status)?._count._all ?? 0

    return {
      rows: records.map((record) => toQueueRow(record)),
      total,
      counts: {
        pending: countOf('PENDING'),
        verified: countOf('VERIFIED'),
        rejected: countOf('REJECTED'),
      },
    }
  }

  async findEligibleApplications(
    search: string | undefined,
    limit: number,
  ): Promise<EligibleApplicationRow[]> {
    const rows = await this.prisma.admissionApplication.findMany({
      where: {
        deletedAt: null,
        status: { in: [...ELIGIBLE_STATUSES] },
        payment: { is: { status: { not: 'VERIFIED' } } },
        ...textFilter(search),
      },
      orderBy: { fullName: 'asc' },
      take: limit,
      select: {
        id: true,
        registrationNumber: true,
        fullName: true,
        status: true,
        wave: { select: { name: true } },
        payment: { select: { amount: true } },
      },
    })
    return rows.map((row) => ({
      applicationId: row.id,
      registrationNumber: row.registrationNumber,
      applicantName: row.fullName,
      applicationStatus: row.status,
      waveName: row.wave.name,
      amount: row.payment?.amount ?? 0,
    }))
  }

  async findInternal(
    query: InternalPaymentsQuery,
  ): Promise<InternalPaymentRow[]> {
    const records = await this.prisma.admissionPayment.findMany({
      where: buildInternalPaymentsWhere(query.statuses),
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      take: query.limit,
      select: INTERNAL_SELECT,
    })

    return records.map((record) => ({
      paymentId: record.id,
      applicationId: record.application.id,
      registrationNumber: record.application.registrationNumber,
      applicantName: record.application.fullName,
      waveName: record.application.wave.name,
      amount: record.amount,
      status: record.status,
      transferDate: record.transferDate,
      verifiedAt: record.verifiedAt,
      bankAccount: record.bankAccount,
    }))
  }
}
