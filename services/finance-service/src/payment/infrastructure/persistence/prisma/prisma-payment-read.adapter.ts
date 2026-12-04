import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import { parseRupiahToCents } from '../../../../shared/domain/money.policy.js'
import type { StudentPaymentRecord } from '../../../domain/entities/payment.entity.js'
import {
  IPaymentReadPort,
  type PayerPaymentSummary,
} from '../../../domain/repositories/payment-read.port.js'
import {
  PAYMENT_INCLUDE,
  toStudentPaymentRecord,
} from './prisma-payment.mapper.js'

@Injectable()
export class PrismaPaymentReadAdapter extends IPaymentReadPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async getPayerPaymentSummary(
    payerUserId: string,
  ): Promise<PayerPaymentSummary> {
    const rows = await this.prisma.$queryRaw<
      {
        total_posted: string
        posted_count: number
        voided_count: number
      }[]
    >`
      SELECT
        COALESCE(SUM(CASE WHEN status = 'POSTED' THEN total_amount ELSE 0 END), 0)::text AS total_posted,
        COUNT(*) FILTER (WHERE status = 'POSTED')::int AS posted_count,
        COUNT(*) FILTER (WHERE status = 'VOIDED')::int AS voided_count
      FROM student_payments
      WHERE payer_user_id = ${payerUserId}::uuid
    `
    const row = rows[0]
    return {
      totalPostedAmountCents: parseRupiahToCents(row?.total_posted ?? '0'),
      postedCount: row?.posted_count ?? 0,
      voidedCount: row?.voided_count ?? 0,
    }
  }

  async findAllByPayerUserId(
    payerUserId: string,
  ): Promise<StudentPaymentRecord[]> {
    const rows = await this.prisma.studentPayment.findMany({
      where: { payerUserId },
      orderBy: [{ paymentDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      include: PAYMENT_INCLUDE,
    })
    return rows.map(toStudentPaymentRecord)
  }
}
