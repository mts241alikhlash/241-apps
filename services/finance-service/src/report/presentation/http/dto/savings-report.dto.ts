import { ApiProperty } from '@nestjs/swagger'
import { StudentSavingsTransactionResponseDto } from '../../../../savings/presentation/http/dto/savings-response.dto.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  SavingsCardReport,
  SavingsRecapItem,
  SavingsRecapReport,
  SavingsRecapTotals,
} from '../../../domain/entities/stage2-report.entity.js'

export class SavingsRecapItemDto {
  @ApiProperty({ format: 'uuid' }) accountId!: string
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentId!: string | null
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) nis!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty() isActive!: boolean
  @ApiProperty({ example: 400000 }) totalDeposits!: number
  @ApiProperty({ example: 75000 }) totalWithdrawals!: number
  @ApiProperty({ example: 325000 }) currentBalance!: number

  static fromDomain(item: SavingsRecapItem): SavingsRecapItemDto {
    const dto = new SavingsRecapItemDto()
    dto.accountId = item.accountId
    dto.userId = item.userId
    dto.studentId = item.studentId
    dto.studentName = item.studentName
    dto.nis = item.nis
    dto.gradeName = item.gradeName
    dto.isActive = item.isActive
    dto.totalDeposits = centsToNumber(item.totalDepositsCents)
    dto.totalWithdrawals = centsToNumber(item.totalWithdrawalsCents)
    dto.currentBalance = centsToNumber(item.currentBalanceCents)
    return dto
  }
}

export class SavingsRecapTotalsDto {
  @ApiProperty({ type: Number }) accountCount!: number
  @ApiProperty({ example: 400000 }) totalDeposits!: number
  @ApiProperty({ example: 75000 }) totalWithdrawals!: number
  @ApiProperty({ example: 325000 }) totalSavingsLiability!: number

  static fromDomain(totals: SavingsRecapTotals): SavingsRecapTotalsDto {
    const dto = new SavingsRecapTotalsDto()
    dto.accountCount = totals.accountCount
    dto.totalDeposits = centsToNumber(totals.totalDepositsCents)
    dto.totalWithdrawals = centsToNumber(totals.totalWithdrawalsCents)
    dto.totalSavingsLiability = centsToNumber(totals.totalSavingsLiabilityCents)
    return dto
  }
}

export class SavingsRecapReportResponseDto {
  @ApiProperty({ example: '2026-12-31' }) asOfDate!: string
  @ApiProperty({ type: () => [SavingsRecapItemDto] })
  items!: SavingsRecapItemDto[]
  @ApiProperty({ type: () => SavingsRecapTotalsDto })
  totals!: SavingsRecapTotalsDto

  static fromDomain(report: SavingsRecapReport): SavingsRecapReportResponseDto {
    const dto = new SavingsRecapReportResponseDto()
    dto.asOfDate = formatWibDate(report.asOfDate)
    dto.items = report.items.map((item) => SavingsRecapItemDto.fromDomain(item))
    dto.totals = SavingsRecapTotalsDto.fromDomain(report.totals)
    return dto
  }
}

export class SavingsCardReportResponseDto {
  @ApiProperty({ example: '2026-12-31' }) asOfDate!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  accountId!: string | null
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentId!: string | null
  @ApiProperty({ type: String, nullable: true }) studentName!: string | null
  @ApiProperty({ type: String, nullable: true }) nis!: string | null
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty() isActive!: boolean
  @ApiProperty({ example: 400000 }) totalDeposits!: number
  @ApiProperty({ example: 75000 }) totalWithdrawals!: number
  @ApiProperty({ example: 325000 }) currentBalance!: number
  @ApiProperty({ type: () => [StudentSavingsTransactionResponseDto] })
  transactions!: StudentSavingsTransactionResponseDto[]

  static fromDomain(report: SavingsCardReport): SavingsCardReportResponseDto {
    const dto = new SavingsCardReportResponseDto()
    dto.asOfDate = formatWibDate(report.asOfDate)
    dto.accountId = report.accountId
    dto.userId = report.userId
    dto.studentId = report.studentId
    dto.studentName = report.studentName
    dto.nis = report.nis
    dto.gradeName = report.gradeName
    dto.isActive = report.isActive
    dto.totalDeposits = centsToNumber(report.totalDepositsCents)
    dto.totalWithdrawals = centsToNumber(report.totalWithdrawalsCents)
    dto.currentBalance = centsToNumber(report.currentBalanceCents)
    dto.transactions = report.transactions.map((tx) =>
      StudentSavingsTransactionResponseDto.fromDomain(tx),
    )
    return dto
  }
}
