import { ApiProperty } from '@nestjs/swagger'
import { StudentBillResponseDto } from '../../../../bill/presentation/http/dto/bill-response.dto.js'
import { StudentPaymentResponseDto } from '../../../../payment/presentation/http/dto/payment-response.dto.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import {
  STUDENT_STATUS_FILTERS,
  type StudentStatusFilter,
} from '../../../../platform/student-lookup/student-lookup.port.js'
import { PAYER_KINDS, type PayerKind } from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  ArrearsPayerItem,
  ArrearsReport,
  ArrearsReportTotals,
  PayerDirectoryEntry,
  StudentBillsPaymentsSummary,
  StudentBillsReport,
  StudentBillsReportSummary,
  StudentLedgerBillItem,
} from '../../../domain/entities/stage2-report.entity.js'

export class ArrearsPayerItemDto {
  @ApiProperty({ format: 'uuid' }) payerUserId!: string
  @ApiProperty({ enum: PAYER_KINDS }) payerKind!: PayerKind
  @ApiProperty() payerName!: string
  @ApiProperty({ type: String, nullable: true }) nis!: string | null
  @ApiProperty({ type: String, nullable: true })
  registrationNumber!: string | null
  @ApiProperty() payerCode!: string
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty({ type: String, nullable: true }) waveName!: string | null
  @ApiProperty({ enum: STUDENT_STATUS_FILTERS, nullable: true })
  studentStatus!: StudentStatusFilter | null
  @ApiProperty({ type: Number }) openBillCount!: number
  @ApiProperty({ example: 1200000 }) runningInstallmentRemaining!: number
  @ApiProperty({ example: 150000 }) overdueAmount!: number
  @ApiProperty({ example: 1350000 }) totalRemaining!: number

  static fromDomain(item: ArrearsPayerItem): ArrearsPayerItemDto {
    const dto = new ArrearsPayerItemDto()
    dto.payerUserId = item.payerUserId
    dto.payerKind = item.payerKind
    dto.payerName = item.payerName
    dto.nis = item.nis
    dto.registrationNumber = item.registrationNumber
    dto.payerCode = item.payerCode
    dto.gradeName = item.gradeName
    dto.waveName = item.waveName
    dto.studentStatus = item.studentStatus
    dto.openBillCount = item.openBillCount
    dto.runningInstallmentRemaining = centsToNumber(
      item.runningInstallmentRemainingCents,
    )
    dto.overdueAmount = centsToNumber(item.overdueAmountCents)
    dto.totalRemaining = centsToNumber(item.totalRemainingCents)
    return dto
  }
}

export class ArrearsReportTotalsDto {
  @ApiProperty({ type: Number }) payerCount!: number
  @ApiProperty({ type: Number }) openBillCount!: number
  @ApiProperty({ example: 1200000 }) runningInstallmentRemaining!: number
  @ApiProperty({ example: 150000 }) overdueAmount!: number
  @ApiProperty({ example: 1350000 }) totalRemaining!: number

  static fromDomain(totals: ArrearsReportTotals): ArrearsReportTotalsDto {
    const dto = new ArrearsReportTotalsDto()
    dto.payerCount = totals.payerCount
    dto.openBillCount = totals.openBillCount
    dto.runningInstallmentRemaining = centsToNumber(
      totals.runningInstallmentRemainingCents,
    )
    dto.overdueAmount = centsToNumber(totals.overdueAmountCents)
    dto.totalRemaining = centsToNumber(totals.totalRemainingCents)
    return dto
  }
}

export class ArrearsReportResponseDto {
  @ApiProperty({ example: '2026-12-31' }) asOfDate!: string
  @ApiProperty({ type: () => [ArrearsPayerItemDto] })
  items!: ArrearsPayerItemDto[]
  @ApiProperty({ type: () => ArrearsReportTotalsDto })
  totals!: ArrearsReportTotalsDto

  static fromDomain(report: ArrearsReport): ArrearsReportResponseDto {
    const dto = new ArrearsReportResponseDto()
    dto.asOfDate = formatWibDate(report.asOfDate)
    dto.items = report.items.map((item) => ArrearsPayerItemDto.fromDomain(item))
    dto.totals = ArrearsReportTotalsDto.fromDomain(report.totals)
    return dto
  }
}

export class PayerDirectoryEntryDto {
  @ApiProperty({ format: 'uuid' }) userId!: string
  @ApiProperty({ enum: PAYER_KINDS }) payerKind!: PayerKind
  @ApiProperty() name!: string
  @ApiProperty({ type: String, nullable: true }) nis!: string | null
  @ApiProperty({ type: String, nullable: true })
  registrationNumber!: string | null
  @ApiProperty() payerCode!: string
  @ApiProperty({ type: String, nullable: true }) gradeName!: string | null
  @ApiProperty({ type: String, nullable: true }) waveName!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  admissionApplicationId!: string | null

  static fromDomain(entry: PayerDirectoryEntry): PayerDirectoryEntryDto {
    const dto = new PayerDirectoryEntryDto()
    dto.userId = entry.userId
    dto.payerKind = entry.payerKind
    dto.name = entry.name
    dto.nis = entry.nis
    dto.registrationNumber = entry.registrationNumber
    dto.payerCode = entry.payerCode
    dto.gradeName = entry.gradeName
    dto.waveName = entry.waveName
    dto.studentId = entry.studentId
    dto.admissionApplicationId = entry.admissionApplicationId
    return dto
  }
}

export class StudentBillsSummaryDto {
  @ApiProperty({ example: 350000 }) totalBilled!: number
  @ApiProperty({ example: 50000 }) totalWaived!: number
  @ApiProperty({ example: 0 }) totalWrittenOff!: number
  @ApiProperty({ example: 40000 }) totalPaid!: number
  @ApiProperty({ example: 0 }) runningInstallmentRemaining!: number
  @ApiProperty({ example: 260000 }) overdueAmount!: number
  @ApiProperty({ example: 260000 }) totalRemaining!: number
  @ApiProperty({ type: Number }) billCount!: number

  static fromDomain(
    summary: StudentBillsReportSummary,
  ): StudentBillsSummaryDto {
    const dto = new StudentBillsSummaryDto()
    dto.totalBilled = centsToNumber(summary.totalBilledCents)
    dto.totalWaived = centsToNumber(summary.totalWaivedCents)
    dto.totalWrittenOff = centsToNumber(summary.totalWrittenOffCents)
    dto.totalPaid = centsToNumber(summary.totalPaidCents)
    dto.runningInstallmentRemaining = centsToNumber(
      summary.runningInstallmentRemainingCents,
    )
    dto.overdueAmount = centsToNumber(summary.overdueAmountCents)
    dto.totalRemaining = centsToNumber(summary.totalRemainingCents)
    dto.billCount = summary.billCount
    return dto
  }
}

export class StudentLedgerBillDto {
  @ApiProperty({ type: () => StudentBillResponseDto })
  bill!: StudentBillResponseDto
  @ApiProperty({ example: 150000 }) remainingAmount!: number
  @ApiProperty() isOverdue!: boolean

  static fromDomain(item: StudentLedgerBillItem): StudentLedgerBillDto {
    const dto = new StudentLedgerBillDto()
    dto.bill = StudentBillResponseDto.fromDomain(item.bill)
    dto.remainingAmount = centsToNumber(item.remainingAmountCents)
    dto.isOverdue = item.isOverdue
    return dto
  }
}

export class StudentBillsPaymentsSummaryDto {
  @ApiProperty({ example: 40000 }) totalPostedAmount!: number
  @ApiProperty({ type: Number }) postedCount!: number
  @ApiProperty({ type: Number }) voidedCount!: number
  @ApiProperty({ type: () => [StudentPaymentResponseDto] })
  payments!: StudentPaymentResponseDto[]

  static fromDomain(
    summary: StudentBillsPaymentsSummary,
  ): StudentBillsPaymentsSummaryDto {
    const dto = new StudentBillsPaymentsSummaryDto()
    dto.totalPostedAmount = centsToNumber(summary.totalPostedAmountCents)
    dto.postedCount = summary.postedCount
    dto.voidedCount = summary.voidedCount
    dto.payments = summary.payments.map((payment) =>
      StudentPaymentResponseDto.fromDomain(payment),
    )
    return dto
  }
}

export class StudentBillsReportResponseDto {
  @ApiProperty({ example: '2026-12-31' }) asOfDate!: string
  @ApiProperty({ type: () => PayerDirectoryEntryDto })
  payerInfo!: PayerDirectoryEntryDto
  @ApiProperty({ type: () => StudentBillsSummaryDto })
  summary!: StudentBillsSummaryDto
  @ApiProperty({ type: () => [StudentLedgerBillDto] })
  bills!: StudentLedgerBillDto[]
  @ApiProperty({ type: () => StudentBillsPaymentsSummaryDto })
  paymentsSummary!: StudentBillsPaymentsSummaryDto

  static fromDomain(report: StudentBillsReport): StudentBillsReportResponseDto {
    const dto = new StudentBillsReportResponseDto()
    dto.asOfDate = formatWibDate(report.asOfDate)
    dto.payerInfo = PayerDirectoryEntryDto.fromDomain(report.payerInfo)
    dto.summary = StudentBillsSummaryDto.fromDomain(report.summary)
    dto.bills = report.bills.map((item) =>
      StudentLedgerBillDto.fromDomain(item),
    )
    dto.paymentsSummary = StudentBillsPaymentsSummaryDto.fromDomain(
      report.paymentsSummary,
    )
    return dto
  }
}
