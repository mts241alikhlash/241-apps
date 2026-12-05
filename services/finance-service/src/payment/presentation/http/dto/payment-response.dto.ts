import { ApiProperty } from '@nestjs/swagger'
import type {
  PaginatedResponse,
  PaginationMeta,
} from '@mts241alikhlash/nest-core/domain'
import type { SchoolProfile } from '../../../../platform/school-profile/school-profile.port.js'
import {
  BILL_STATUSES,
  type BillStatus,
  PAYER_KINDS,
  type PayerKind,
  PAYMENT_METHODS,
  type PaymentMethod,
  PAYMENT_STATUSES,
  type PaymentStatus,
} from '../../../../shared/domain/enums.js'
import { centsToNumber } from '../../../../shared/domain/money.policy.js'
import type {
  PaymentReceipt,
  PaymentReceiptBillSummary,
  PaymentReceiptItem,
} from '../../../application/use-cases/get-payment-receipt/get-payment-receipt.use-case.js'
import type {
  PaymentProofFileRecord,
  StudentPaymentAllocationRecord,
  StudentPaymentRecord,
} from '../../../domain/entities/payment.entity.js'

export class PaymentProofFileResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() originalName!: string
  @ApiProperty() mimeType!: string
  @ApiProperty({ type: Number }) sizeBytes!: number
  @ApiProperty() storageKey!: string
  @ApiProperty({ format: 'uuid' }) uploadedBy!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string

  static fromDomain(file: PaymentProofFileRecord): PaymentProofFileResponseDto {
    const dto = new PaymentProofFileResponseDto()
    dto.id = file.id
    dto.originalName = file.originalName
    dto.mimeType = file.mimeType
    dto.sizeBytes = file.sizeBytes
    dto.storageKey = file.storageKey
    dto.uploadedBy = file.uploadedBy
    dto.createdAt = file.createdAt.toISOString()
    return dto
  }
}

export class StudentPaymentAllocationResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) paymentId!: string
  @ApiProperty({ format: 'uuid' }) billId!: string
  @ApiProperty({ format: 'uuid' }) billItemId!: string
  @ApiProperty({ example: 150000 }) amount!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: string

  static fromDomain(
    alloc: StudentPaymentAllocationRecord,
  ): StudentPaymentAllocationResponseDto {
    const dto = new StudentPaymentAllocationResponseDto()
    dto.id = alloc.id
    dto.paymentId = alloc.paymentId
    dto.billId = alloc.billId
    dto.billItemId = alloc.billItemId
    dto.amount = centsToNumber(alloc.amountCents)
    dto.createdAt = alloc.createdAt.toISOString()
    return dto
  }
}

export class StudentPaymentResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ example: 'KWT-202612-0001' }) receiptNumber!: string
  @ApiProperty({ format: 'date-time' }) paymentDate!: string
  @ApiProperty({ format: 'uuid' }) payerUserId!: string
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty({ enum: PAYMENT_METHODS }) paymentMethod!: PaymentMethod
  @ApiProperty({ example: 150000 }) totalAmount!: number
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  proofFileId!: string | null
  @ApiProperty({ type: () => PaymentProofFileResponseDto, nullable: true })
  proofFile!: PaymentProofFileResponseDto | null
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ enum: PAYMENT_STATUSES }) status!: PaymentStatus
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ format: 'uuid' }) receivedBy!: string
  @ApiProperty({ format: 'uuid' }) journalEntryId!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ format: 'date-time' }) updatedAt!: string
  @ApiProperty({ type: () => [StudentPaymentAllocationResponseDto] })
  allocations!: StudentPaymentAllocationResponseDto[]

  static fromDomain(entity: StudentPaymentRecord): StudentPaymentResponseDto {
    const dto = new StudentPaymentResponseDto()
    dto.id = entity.id
    dto.receiptNumber = entity.receiptNumber
    dto.paymentDate = entity.paymentDate.toISOString()
    dto.payerUserId = entity.payerUserId
    dto.cashAccountId = entity.cashAccountId
    dto.paymentMethod = entity.paymentMethod
    dto.totalAmount = centsToNumber(entity.totalAmountCents)
    dto.proofFileId = entity.proofFileId
    dto.proofFile = entity.proofFile
      ? PaymentProofFileResponseDto.fromDomain(entity.proofFile)
      : null
    dto.note = entity.note
    dto.status = entity.status
    dto.voidReason = entity.voidReason
    dto.receivedBy = entity.receivedBy
    dto.journalEntryId = entity.journalEntryId
    dto.createdAt = entity.createdAt.toISOString()
    dto.updatedAt = entity.updatedAt.toISOString()
    dto.allocations = entity.allocations.map((alloc) =>
      StudentPaymentAllocationResponseDto.fromDomain(alloc),
    )
    return dto
  }
}

export class StudentPaymentListMetaDto {
  @ApiProperty({ type: Number }) page!: number
  @ApiProperty({ type: Number }) limit!: number
  @ApiProperty({ type: Number }) total!: number
  @ApiProperty({ type: Number }) totalPages!: number

  static fromDomain(meta: PaginationMeta): StudentPaymentListMetaDto {
    const dto = new StudentPaymentListMetaDto()
    dto.page = meta.page
    dto.limit = meta.limit
    dto.total = meta.total
    dto.totalPages = meta.totalPages
    return dto
  }
}

export class StudentPaymentListResponseDto {
  @ApiProperty({ type: () => [StudentPaymentResponseDto] })
  data!: StudentPaymentResponseDto[]

  @ApiProperty({ type: () => StudentPaymentListMetaDto })
  meta!: StudentPaymentListMetaDto

  static fromDomain(
    result: PaginatedResponse<StudentPaymentRecord>,
  ): StudentPaymentListResponseDto {
    const dto = new StudentPaymentListResponseDto()
    dto.data = result.data.map((row) =>
      StudentPaymentResponseDto.fromDomain(row),
    )
    dto.meta = StudentPaymentListMetaDto.fromDomain(result.meta)
    return dto
  }
}

export class ReceiptSchoolLetterheadDto {
  @ApiProperty() name!: string
  @ApiProperty({ type: String, nullable: true }) email!: string | null
  @ApiProperty({ type: String, nullable: true }) phone!: string | null
  @ApiProperty({ type: String, nullable: true }) nsm!: string | null
  @ApiProperty({ type: String, nullable: true }) npsn!: string | null
  @ApiProperty({ type: String, nullable: true }) address!: string | null

  static fromDomain(profile: SchoolProfile): ReceiptSchoolLetterheadDto {
    const dto = new ReceiptSchoolLetterheadDto()
    dto.name = profile.name
    dto.email = profile.email
    dto.phone = profile.phone
    dto.nsm = profile.nsm
    dto.npsn = profile.npsn
    dto.address = profile.address
    return dto
  }
}

export class PaymentReceiptItemResponseDto {
  @ApiProperty({ format: 'uuid' }) allocationId!: string
  @ApiProperty({ format: 'uuid' }) billId!: string
  @ApiProperty({ example: 'INV-202612-0001' }) billNumber!: string
  @ApiProperty({ format: 'uuid' }) billItemId!: string
  @ApiProperty() description!: string
  @ApiProperty({ example: 150000 }) amount!: number
  @ApiProperty({ example: 900000 }) billItemTotalAmount!: number
  @ApiProperty({ example: 150000 }) billItemPaidAmount!: number
  @ApiProperty({ example: 750000 }) billItemRemainingAmount!: number

  static fromDomain(item: PaymentReceiptItem): PaymentReceiptItemResponseDto {
    const dto = new PaymentReceiptItemResponseDto()
    dto.allocationId = item.allocationId
    dto.billId = item.billId
    dto.billNumber = item.billNumber
    dto.billItemId = item.billItemId
    dto.description = item.description
    dto.amount = centsToNumber(item.amountCents)
    dto.billItemTotalAmount = centsToNumber(item.billItemTotalAmountCents)
    dto.billItemPaidAmount = centsToNumber(item.billItemPaidAmountCents)
    dto.billItemRemainingAmount = centsToNumber(
      item.billItemRemainingAmountCents,
    )
    return dto
  }
}

export class PaymentReceiptBillResponseDto {
  @ApiProperty({ format: 'uuid' }) billId!: string
  @ApiProperty({ example: 'INV-202612-0001' }) billNumber!: string
  @ApiProperty({ example: 1500000 }) totalAmount!: number
  @ApiProperty({ example: 0 }) waivedAmount!: number
  @ApiProperty({ example: 0 }) writtenOffAmount!: number
  @ApiProperty({ example: 250000 }) paidAmount!: number
  @ApiProperty({ example: 1250000 }) remainingAmount!: number
  @ApiProperty({ enum: BILL_STATUSES }) status!: BillStatus

  static fromDomain(
    bill: PaymentReceiptBillSummary,
  ): PaymentReceiptBillResponseDto {
    const dto = new PaymentReceiptBillResponseDto()
    dto.billId = bill.billId
    dto.billNumber = bill.billNumber
    dto.totalAmount = centsToNumber(bill.totalAmountCents)
    dto.waivedAmount = centsToNumber(bill.waivedAmountCents)
    dto.writtenOffAmount = centsToNumber(bill.writtenOffAmountCents)
    dto.paidAmount = centsToNumber(bill.paidAmountCents)
    dto.remainingAmount = centsToNumber(bill.remainingAmountCents)
    dto.status = bill.status
    return dto
  }
}

export class PaymentReceiptResponseDto {
  @ApiProperty({ type: () => ReceiptSchoolLetterheadDto })
  school!: ReceiptSchoolLetterheadDto
  @ApiProperty({ format: 'uuid' }) paymentId!: string
  @ApiProperty({ example: 'KWT-202612-0001' }) receiptNumber!: string
  @ApiProperty({ format: 'date-time' }) paymentDate!: string
  @ApiProperty({ format: 'uuid' }) payerUserId!: string
  @ApiProperty({ enum: PAYER_KINDS, nullable: true })
  payerKind!: PayerKind | null
  @ApiProperty() payerName!: string
  @ApiProperty() payerCode!: string
  @ApiProperty({ format: 'uuid' }) cashAccountId!: string
  @ApiProperty({ type: String, nullable: true }) cashAccountName!: string | null
  @ApiProperty({ enum: PAYMENT_METHODS }) paymentMethod!: PaymentMethod
  @ApiProperty({ example: 250000 }) totalAmount!: number
  @ApiProperty({ example: 1250000 }) remainingAmount!: number
  @ApiProperty({ enum: PAYMENT_STATUSES }) status!: PaymentStatus
  @ApiProperty({ type: String, nullable: true }) note!: string | null
  @ApiProperty({ type: String, nullable: true }) voidReason!: string | null
  @ApiProperty({ format: 'uuid' }) receivedBy!: string
  @ApiProperty({ format: 'uuid' }) journalEntryId!: string
  @ApiProperty({ format: 'date-time' }) createdAt!: string
  @ApiProperty({ type: () => [PaymentReceiptItemResponseDto] })
  items!: PaymentReceiptItemResponseDto[]
  @ApiProperty({ type: () => [PaymentReceiptBillResponseDto] })
  bills!: PaymentReceiptBillResponseDto[]

  static fromDomain(receipt: PaymentReceipt): PaymentReceiptResponseDto {
    const dto = new PaymentReceiptResponseDto()
    dto.school = ReceiptSchoolLetterheadDto.fromDomain(receipt.school)
    dto.paymentId = receipt.paymentId
    dto.receiptNumber = receipt.receiptNumber
    dto.paymentDate = receipt.paymentDate.toISOString()
    dto.payerUserId = receipt.payerUserId
    dto.payerKind = receipt.payerKind
    dto.payerName = receipt.payerName
    dto.payerCode = receipt.payerCode
    dto.cashAccountId = receipt.cashAccountId
    dto.cashAccountName = receipt.cashAccountName
    dto.paymentMethod = receipt.paymentMethod
    dto.totalAmount = centsToNumber(receipt.totalAmountCents)
    dto.remainingAmount = centsToNumber(receipt.remainingAmountCents)
    dto.status = receipt.status
    dto.note = receipt.note
    dto.voidReason = receipt.voidReason
    dto.receivedBy = receipt.receivedBy
    dto.journalEntryId = receipt.journalEntryId
    dto.createdAt = receipt.createdAt.toISOString()
    dto.items = receipt.items.map((item) =>
      PaymentReceiptItemResponseDto.fromDomain(item),
    )
    dto.bills = receipt.bills.map((bill) =>
      PaymentReceiptBillResponseDto.fromDomain(bill),
    )
    return dto
  }
}
