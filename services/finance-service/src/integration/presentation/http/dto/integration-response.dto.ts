import { ApiProperty } from '@nestjs/swagger'
import type {
  PostedJournal,
  PostedJournalLine,
} from '../../../../ledger/domain/ledger.port.js'
import {
  ADMISSION_PAYMENT_STATUSES,
  type AdmissionPaymentBankAccountRef,
  type AdmissionPaymentStatusFilter,
} from '../../../../platform/admission-payments/admission-payments.port.js'
import {
  PAYROLL_RUN_KINDS,
  PAYROLL_RUN_STATUSES,
  type PayrollRunKindFilter,
  type PayrollRunStatusFilter,
  type PayrollRunTotalsRef,
} from '../../../../platform/payroll-runs/payroll-runs.port.js'
import {
  JOURNAL_SOURCE_TYPES,
  JOURNAL_STATUSES,
  type JournalSourceType,
  type JournalStatus,
} from '../../../../shared/domain/enums.js'
import {
  centsToNumber,
  parseRupiahToCents,
} from '../../../../shared/domain/money.policy.js'
import type {
  AdmissionPaymentQueueItem,
  PayrollRunQueueItem,
  PostAdmissionPaymentsResult,
  PostPayrollRunResult,
} from '../../../domain/entities/integration.entity.js'

export class AdmissionPaymentBankAccountResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() bankName!: string
  @ApiProperty() accountNumber!: string
  @ApiProperty() accountHolder!: string

  static fromDomain(
    bank: AdmissionPaymentBankAccountRef,
  ): AdmissionPaymentBankAccountResponseDto {
    const dto = new AdmissionPaymentBankAccountResponseDto()
    dto.id = bank.id
    dto.bankName = bank.bankName
    dto.accountNumber = bank.accountNumber
    dto.accountHolder = bank.accountHolder
    return dto
  }
}

export class AdmissionPaymentIntegrationItemDto {
  @ApiProperty({ format: 'uuid' }) paymentId!: string
  @ApiProperty({ format: 'uuid' }) applicationId!: string
  @ApiProperty() registrationNumber!: string
  @ApiProperty() applicantName!: string
  @ApiProperty() waveName!: string
  @ApiProperty({ example: 200000 }) amount!: number
  @ApiProperty({ enum: ADMISSION_PAYMENT_STATUSES })
  status!: AdmissionPaymentStatusFilter
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  transferDate!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  verifiedAt!: string | null
  @ApiProperty({
    type: () => AdmissionPaymentBankAccountResponseDto,
    nullable: true,
  })
  bankAccount!: AdmissionPaymentBankAccountResponseDto | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  importedJournalId!: string | null
  @ApiProperty({ type: String, nullable: true })
  importedEntryNumber!: string | null
  @ApiProperty() statusMismatch!: boolean

  static fromDomain(
    item: AdmissionPaymentQueueItem,
  ): AdmissionPaymentIntegrationItemDto {
    const dto = new AdmissionPaymentIntegrationItemDto()
    dto.paymentId = item.paymentId
    dto.applicationId = item.applicationId
    dto.registrationNumber = item.registrationNumber
    dto.applicantName = item.applicantName
    dto.waveName = item.waveName
    dto.amount = item.amount
    dto.status = item.status
    dto.transferDate = item.transferDate
    dto.verifiedAt = item.verifiedAt
    dto.bankAccount = item.bankAccount
      ? AdmissionPaymentBankAccountResponseDto.fromDomain(item.bankAccount)
      : null
    dto.importedJournalId = item.importedJournalId
    dto.importedEntryNumber = item.importedEntryNumber
    dto.statusMismatch = item.statusMismatch
    return dto
  }
}

export class IntegrationJournalLineResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 1 }) lineOrder!: number
  @ApiProperty({ format: 'uuid' }) accountId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  fundId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  categoryId!: string | null
  @ApiProperty({ example: 200000 }) debit!: number
  @ApiProperty({ example: 0 }) credit!: number
  @ApiProperty({ type: String, nullable: true }) memo!: string | null

  static fromDomain(
    line: PostedJournalLine,
  ): IntegrationJournalLineResponseDto {
    const dto = new IntegrationJournalLineResponseDto()
    dto.id = line.id
    dto.lineOrder = line.lineOrder
    dto.accountId = line.accountId
    dto.fundId = line.fundId
    dto.categoryId = line.categoryId
    dto.debit = centsToNumber(line.debitCents)
    dto.credit = centsToNumber(line.creditCents)
    dto.memo = line.memo
    return dto
  }
}

export class IntegrationJournalEntryResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KM-202612-0001' }) entryNumber!: string
  @ApiProperty({ format: 'date-time' }) entryDate!: string
  @ApiProperty() description!: string
  @ApiProperty({ enum: JOURNAL_SOURCE_TYPES }) sourceType!: JournalSourceType
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  sourceId!: string | null
  @ApiProperty({ type: String, nullable: true }) sourceRef!: string | null
  @ApiProperty({ enum: JOURNAL_STATUSES }) status!: JournalStatus
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reversesEntryId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reversedByEntryId!: string | null
  @ApiProperty({ format: 'uuid' }) createdBy!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ type: () => [IntegrationJournalLineResponseDto] })
  lines!: IntegrationJournalLineResponseDto[]

  static fromDomain(entry: PostedJournal): IntegrationJournalEntryResponseDto {
    const dto = new IntegrationJournalEntryResponseDto()
    dto.id = entry.id
    dto.entryNumber = entry.entryNumber
    dto.entryDate = entry.entryDate.toISOString()
    dto.description = entry.description
    dto.sourceType = entry.sourceType
    dto.sourceId = entry.sourceId
    dto.sourceRef = entry.sourceRef
    dto.status = entry.status
    dto.reversesEntryId = entry.reversesEntryId
    dto.reversedByEntryId = entry.reversedByEntryId
    dto.createdBy = entry.createdBy
    dto.createdAt = entry.createdAt.toISOString()
    dto.lines = entry.lines.map((line) =>
      IntegrationJournalLineResponseDto.fromDomain(line),
    )
    return dto
  }
}

export class PostAdmissionPaymentsResponseDto {
  @ApiProperty({ type: Number }) importedCount!: number
  @ApiProperty({ example: 200000 }) totalAmount!: number
  @ApiProperty({ type: () => [IntegrationJournalEntryResponseDto] })
  entries!: IntegrationJournalEntryResponseDto[]

  static fromDomain(
    result: PostAdmissionPaymentsResult,
  ): PostAdmissionPaymentsResponseDto {
    const dto = new PostAdmissionPaymentsResponseDto()
    dto.importedCount = result.importedCount
    dto.totalAmount = centsToNumber(result.totalAmountCents)
    dto.entries = result.entries.map((entry) =>
      IntegrationJournalEntryResponseDto.fromDomain(entry),
    )
    return dto
  }
}

export class PayrollRunIntegrationTotalsDto {
  @ApiProperty({ type: Number }) employeeCount!: number
  @ApiProperty({ example: 150000000 }) gross!: number
  @ApiProperty({ example: 3000000 }) deductions!: number
  @ApiProperty({ example: 147000000 }) net!: number

  static fromDomain(
    totals: PayrollRunTotalsRef,
  ): PayrollRunIntegrationTotalsDto {
    const dto = new PayrollRunIntegrationTotalsDto()
    dto.employeeCount = totals.employeeCount
    dto.gross = centsToNumber(parseRupiahToCents(totals.gross))
    dto.deductions = centsToNumber(parseRupiahToCents(totals.deductions))
    dto.net = centsToNumber(parseRupiahToCents(totals.net))
    return dto
  }
}

export class PayrollRunIntegrationItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 2026 }) year!: number
  @ApiProperty({ example: 11 }) month!: number
  @ApiProperty({ enum: PAYROLL_RUN_KINDS }) kind!: PayrollRunKindFilter
  @ApiProperty({ example: 1 }) sequence!: number
  @ApiProperty({ enum: PAYROLL_RUN_STATUSES }) status!: PayrollRunStatusFilter
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  approvedAt!: string | null
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ type: () => PayrollRunIntegrationTotalsDto })
  totals!: PayrollRunIntegrationTotalsDto
  @ApiProperty({ example: 147000000 }) postedNet!: number
  @ApiProperty({ example: 500000 }) deltaNet!: number
  @ApiProperty() superseded!: boolean
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  importedJournalId!: string | null
  @ApiProperty({ type: String, nullable: true })
  importedEntryNumber!: string | null

  static fromDomain(item: PayrollRunQueueItem): PayrollRunIntegrationItemDto {
    const dto = new PayrollRunIntegrationItemDto()
    dto.id = item.id
    dto.year = item.year
    dto.month = item.month
    dto.kind = item.kind
    dto.sequence = item.sequence
    dto.status = item.status
    dto.note = item.note
    dto.approvedAt = item.approvedAt
    dto.createdAt = item.createdAt
    dto.totals = PayrollRunIntegrationTotalsDto.fromDomain(item.totals)
    dto.postedNet = centsToNumber(item.postedNetCents)
    dto.deltaNet = centsToNumber(item.deltaNetCents)
    dto.superseded = item.superseded
    dto.importedJournalId = item.importedJournalId
    dto.importedEntryNumber = item.importedEntryNumber
    return dto
  }
}

export class PostPayrollRunResponseDto {
  @ApiProperty({ format: 'uuid' }) payrollRunId!: string
  @ApiProperty({ example: 2026 }) year!: number
  @ApiProperty({ example: 11 }) month!: number
  @ApiProperty({ enum: PAYROLL_RUN_KINDS }) kind!: PayrollRunKindFilter
  @ApiProperty({ example: 1 }) sequence!: number
  @ApiProperty({ example: 147000000 }) postedNetBefore!: number
  @ApiProperty({ example: 500000 }) deltaNet!: number
  @ApiProperty({ example: 147500000 }) postedNetAfter!: number
  @ApiProperty({ type: () => IntegrationJournalEntryResponseDto })
  journal!: IntegrationJournalEntryResponseDto

  static fromDomain(result: PostPayrollRunResult): PostPayrollRunResponseDto {
    const dto = new PostPayrollRunResponseDto()
    dto.payrollRunId = result.payrollRunId
    dto.year = result.year
    dto.month = result.month
    dto.kind = result.kind
    dto.sequence = result.sequence
    dto.postedNetBefore = centsToNumber(result.postedNetBeforeCents)
    dto.deltaNet = centsToNumber(result.deltaNetCents)
    dto.postedNetAfter = centsToNumber(result.postedNetAfterCents)
    dto.journal = IntegrationJournalEntryResponseDto.fromDomain(result.journal)
    return dto
  }
}
