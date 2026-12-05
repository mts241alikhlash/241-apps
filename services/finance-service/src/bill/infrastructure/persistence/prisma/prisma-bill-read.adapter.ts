import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import {
  IBillReadPort,
  type PayerReceivablesSummary,
  type ReceivablesSummary,
  type UnpaidBillsReadFilter,
} from '../../../domain/repositories/bill-read.port.js'
import {
  readBillsByPayerUserId,
  readPayerReceivablesSummary,
  readReceivablesSummary,
  readUnpaidBills,
} from './prisma-bill.reader.js'

@Injectable()
export class PrismaBillReadAdapter extends IBillReadPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  getReceivablesSummary(todayWib: Date): Promise<ReceivablesSummary> {
    return readReceivablesSummary(this.prisma, todayWib)
  }

  getPayerReceivablesSummary(
    payerUserId: string,
    todayWib: Date,
  ): Promise<PayerReceivablesSummary> {
    return readPayerReceivablesSummary(this.prisma, payerUserId, todayWib)
  }

  findUnpaidBills(filter: UnpaidBillsReadFilter): Promise<StudentBillRecord[]> {
    return readUnpaidBills(this.prisma, filter)
  }

  findAllByPayerUserId(
    payerUserId: string,
    filter?: { academicYearId?: string; fundId?: string },
  ): Promise<StudentBillRecord[]> {
    return readBillsByPayerUserId(this.prisma, payerUserId, filter)
  }
}
