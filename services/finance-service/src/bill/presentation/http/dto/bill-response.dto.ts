import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import {
  BILL_ADJUSTMENT_KINDS,
  type BillAdjustmentKind,
  BILL_STATUSES,
  type BillStatus,
  PAYER_KINDS,
  type PayerKind,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type { BulkSppResult } from '../../../application/use-cases/bulk-spp/bulk-spp.use-case.js'
import type {
  StudentBillAdjustmentRecord,
  StudentBillItemRecord,
  StudentBillRecord,
} from '../../../domain/entities/bill.entity.js'
import {
  computeBillItemRemainingCents,
  computeBillRemainingCents,
} from '../../../domain/policies/bill.policy.js'

export class BillItemResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) billId!: string
  @ApiProperty({ format: 'uuid' }) payerUserId!: string
  @ApiProperty({ format: 'uuid' }) feeTypeId!: string
  @ApiProperty({ format: 'uuid' }) fundId!: string
  @ApiProperty({ format: 'uuid' }) categoryId!: string
  @ApiProperty({ format: 'uuid' }) receivableCoaId!: string
  @ApiProperty({ format: 'uuid' }) revenueCoaId!: string
  @ApiProperty() description!: string
  @ApiProperty({ type: Number, nullable: true }) periodYear!: number | null
  @ApiProperty({ type: Number, nullable: true }) periodMonth!: number | null
  @ApiProperty({ example: 150000 }) amount!: number
  @ApiProperty({ example: 0 }) waivedAmount!: number
  @ApiProperty({ example: 0 }) writtenOffAmount!: number
  @ApiProperty({ example: 0 }) paidAmount!: number
  @ApiProperty({ example: 150000 }) remainingAmount!: number
  @ApiProperty() isVoided!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string

  static fromDomain(item: StudentBillItemRecord): BillItemResponseDto {
    const dto = new BillItemResponseDto()
    dto.id = item.id
    dto.billId = item.billId
    dto.payerUserId = item.payerUserId
    dto.feeTypeId = item.feeTypeId
    dto.fundId = item.fundId
    dto.categoryId = item.categoryId
    dto.receivableCoaId = item.receivableCoaId
    dto.revenueCoaId = item.revenueCoaId
    dto.description = item.description
    dto.periodYear = item.periodYear
    dto.periodMonth = item.periodMonth
    dto.amount = centsToNumber(item.amountCents)
    dto.waivedAmount = centsToNumber(item.waivedAmountCents)
    dto.writtenOffAmount = centsToNumber(item.writtenOffAmountCents)
    dto.paidAmount = centsToNumber(item.paidAmountCents)
    dto.remainingAmount = centsToNumber(computeBillItemRemainingCents(item))
    dto.isVoided = item.isVoided
    dto.createdAt = item.createdAt.toISOString()
    dto.updatedAt = item.updatedAt.toISOString()
    return dto
  }
}

export class BillAdjustmentResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) billId!: string
  @ApiProperty({ format: 'uuid' }) billItemId!: string
  @ApiProperty({ enum: BILL_ADJUSTMENT_KINDS }) kind!: BillAdjustmentKind
  @ApiProperty({ example: 50000 }) amount!: number
  @ApiProperty() reason!: string
  @ApiProperty({ format: 'uuid' }) approvedBy!: string
  @ApiProperty({ format: 'uuid' }) journalEntryId!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string

  static fromDomain(
    adj: StudentBillAdjustmentRecord,
  ): BillAdjustmentResponseDto {
    const dto = new BillAdjustmentResponseDto()
    dto.id = adj.id
    dto.billId = adj.billId
    dto.billItemId = adj.billItemId
    dto.kind = adj.kind
    dto.amount = centsToNumber(adj.amountCents)
    dto.reason = adj.reason
    dto.approvedBy = adj.approvedBy
    dto.journalEntryId = adj.journalEntryId
    dto.createdAt = adj.createdAt.toISOString()
    return dto
  }
}

export class StudentBillResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'INV-202612-0001' }) billNumber!: string
  @ApiProperty({ format: 'uuid' }) payerUserId!: string
  @ApiProperty({ enum: PAYER_KINDS }) payerKind!: PayerKind
  @ApiProperty() payerNameSnapshot!: string
  @ApiProperty() payerCodeSnapshot!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  admissionApplicationId!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  studentId!: string | null
  @ApiProperty({ format: 'uuid' }) academicYearId!: string
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  semesterId!: string | null
  @ApiProperty({ type: Number, nullable: true }) periodYear!: number | null
  @ApiProperty({ type: Number, nullable: true }) periodMonth!: number | null
  @ApiProperty({ format: 'date-time' }) issueDate!: string
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  dueDate!: string | null
  @ApiProperty() isOpeningBalance!: boolean
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  feePackageId!: string | null
  @ApiProperty({ example: 150000 }) totalAmount!: number
  @ApiProperty({ example: 0 }) waivedAmount!: number
  @ApiProperty({ example: 0 }) writtenOffAmount!: number
  @ApiProperty({ example: 0 }) paidAmount!: number
  @ApiProperty({ example: 150000 }) remainingAmount!: number
  @ApiProperty({ enum: BILL_STATUSES }) status!: BillStatus
  @ApiProperty({ type: Number, nullable: true })
  maxInstallmentSemesters!: number | null
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  issueJournalEntryId!: string | null
  @ApiProperty({ format: 'uuid' }) createdBy!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string
  @ApiProperty({ type: () => [BillItemResponseDto] })
  items!: BillItemResponseDto[]
  @ApiProperty({ type: () => [BillAdjustmentResponseDto] })
  adjustments!: BillAdjustmentResponseDto[]

  static fromDomain(entity: StudentBillRecord): StudentBillResponseDto {
    const dto = new StudentBillResponseDto()
    dto.id = entity.id
    dto.billNumber = entity.billNumber
    dto.payerUserId = entity.payerUserId
    dto.payerKind = entity.payerKind
    dto.payerNameSnapshot = entity.payerNameSnapshot
    dto.payerCodeSnapshot = entity.payerCodeSnapshot
    dto.admissionApplicationId = entity.admissionApplicationId
    dto.studentId = entity.studentId
    dto.academicYearId = entity.academicYearId
    dto.semesterId = entity.semesterId
    dto.periodYear = entity.periodYear
    dto.periodMonth = entity.periodMonth
    dto.issueDate = entity.issueDate.toISOString()
    dto.dueDate = entity.dueDate ? entity.dueDate.toISOString() : null
    dto.isOpeningBalance = entity.isOpeningBalance
    dto.feePackageId = entity.feePackageId
    dto.totalAmount = centsToNumber(entity.totalAmountCents)
    dto.waivedAmount = centsToNumber(entity.waivedAmountCents)
    dto.writtenOffAmount = centsToNumber(entity.writtenOffAmountCents)
    dto.paidAmount = centsToNumber(entity.paidAmountCents)
    dto.remainingAmount = centsToNumber(computeBillRemainingCents(entity))
    dto.status = entity.status
    dto.maxInstallmentSemesters = entity.maxInstallmentSemesters
    dto.note = entity.note
    dto.voidReason = entity.voidReason
    dto.issueJournalEntryId = entity.issueJournalEntryId
    dto.createdBy = entity.createdBy
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    dto.items = entity.items.map((item) => BillItemResponseDto.fromDomain(item))
    dto.adjustments = entity.adjustments.map((adj) =>
      BillAdjustmentResponseDto.fromDomain(adj),
    )
    return dto
  }
}

export class StudentBillListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): StudentBillListMetaDto {
    const dto = new StudentBillListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class StudentBillListResponseDto {
  @ApiProperty({ type: () => [StudentBillResponseDto] })
  data!: StudentBillResponseDto[]

  @ApiProperty({ type: () => StudentBillListMetaDto })
  meta!: StudentBillListMetaDto

  static fromDomain(
    result: PaginatedResponse<StudentBillRecord>,
  ): StudentBillListResponseDto {
    const dto = new StudentBillListResponseDto()
    dto.data = result.data.map((row) => StudentBillResponseDto.fromDomain(row))
    dto.meta = StudentBillListMetaDto.fromDomain(result.meta)
    return dto
  }
}

export class BulkSppResponseDto {
  @ApiProperty({ type: Number }) createdCount!: number
  @ApiProperty({ type: Number }) skippedCount!: number
  @ApiProperty({ type: () => [StudentBillResponseDto] })
  bills!: StudentBillResponseDto[]

  static fromDomain(result: BulkSppResult): BulkSppResponseDto {
    const dto = new BulkSppResponseDto()
    dto.createdCount = result.createdCount
    dto.skippedCount = result.skippedCount
    dto.bills = result.bills.map((bill) =>
      StudentBillResponseDto.fromDomain(bill),
    )
    return dto
  }
}
