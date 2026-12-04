import { Injectable, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ISavingsReadPort } from '../../../../savings/domain/repositories/savings-read.port.js'
import { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import type { SavingsCardReport } from '../../../domain/entities/stage2-report.entity.js'
import { resolveAsOfDate } from '../../../domain/policies/report-date.policy.js'
import { buildSavingsCardReport } from '../../../domain/policies/stage2-reports.policy.js'
import { PayerDirectoryService } from '../../services/payer-directory.service.js'

export interface GetSavingsCardReportInput {
  userId: string
  asOfDate?: Date
  fromDate?: Date
  toDate?: Date
}

@Injectable()
export class GetSavingsCardReportUseCase {
  constructor(
    private readonly savings: ISavingsRepository,
    private readonly savingsReads: ISavingsReadPort,
    private readonly directory: PayerDirectoryService,
    private readonly config: ConfigService,
  ) {}

  async execute(input: GetSavingsCardReportInput): Promise<SavingsCardReport> {
    const timeZone = this.config.get<string>('SCHOOL_TIME_ZONE', 'Asia/Jakarta')
    const asOfDate = resolveAsOfDate({ asOfDate: input.asOfDate, timeZone })

    const [account, student] = await Promise.all([
      this.savings.findAccountByUserId(input.userId),
      this.directory.findOptionalStudentByUserId(input.userId),
    ])

    if (!account && !student) {
      throw new NotFoundException('Student savings account not found')
    }

    const transactions = account
      ? await this.savingsReads.findAllTransactionsByAccountId(account.id, {
          fromDate: input.fromDate,
          toDate: input.toDate,
        })
      : []

    return buildSavingsCardReport({
      asOfDate,
      userId: input.userId,
      student,
      account,
      transactions,
    })
  }
}
