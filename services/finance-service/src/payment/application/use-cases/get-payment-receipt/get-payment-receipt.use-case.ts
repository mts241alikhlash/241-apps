import { Injectable, NotFoundException } from '@nestjs/common'
import type { StudentBillRecord } from '../../../../bill/domain/entities/bill.entity.js'
import {
  computeBillItemRemainingCents,
  computeBillRemainingCents,
} from '../../../../bill/domain/policies/bill.policy.js'
import { IBillRepository } from '../../../../bill/domain/repositories/bill.repository.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import {
  ISchoolProfilePort,
  type SchoolProfile,
} from '../../../../platform/school-profile/school-profile.port.js'
import type {
  BillStatus,
  PayerKind,
  PaymentMethod,
  PaymentStatus,
} from '../../../../shared/domain/enums.js'
import { sumCents } from '../../../../shared/domain/money.policy.js'
import { IPaymentRepository } from '../../../domain/repositories/payment.repository.js'

const DEFAULT_SCHOOL_NAME = 'MTs Persis 241 Al-Ikhlash'

export interface PaymentReceiptItem {
  allocationId: string
  billId: string
  billNumber: string
  billItemId: string
  description: string
  amountCents: bigint
  billItemTotalAmountCents: bigint
  billItemPaidAmountCents: bigint
  billItemRemainingAmountCents: bigint
}

export interface PaymentReceiptBillSummary {
  billId: string
  billNumber: string
  totalAmountCents: bigint
  waivedAmountCents: bigint
  writtenOffAmountCents: bigint
  paidAmountCents: bigint
  remainingAmountCents: bigint
  status: BillStatus
}

export interface PaymentReceipt {
  school: SchoolProfile
  paymentId: string
  receiptNumber: string
  paymentDate: Date
  payerUserId: string
  payerKind: PayerKind | null
  payerName: string
  payerCode: string
  cashAccountId: string
  cashAccountName: string | null
  paymentMethod: PaymentMethod
  totalAmountCents: bigint
  remainingAmountCents: bigint
  status: PaymentStatus
  note: string | null
  voidReason: string | null
  receivedBy: string
  journalEntryId: string
  createdAt: Date
  items: PaymentReceiptItem[]
  bills: PaymentReceiptBillSummary[]
}

@Injectable()
export class GetPaymentReceiptUseCase {
  constructor(
    private readonly payments: IPaymentRepository,
    private readonly bills: IBillRepository,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly schoolProfile: ISchoolProfilePort,
  ) {}

  async execute(
    id: string,
    expectedPayerUserId?: string,
  ): Promise<PaymentReceipt> {
    const payment = await this.payments.findById(id)
    if (
      !payment ||
      (expectedPayerUserId !== undefined &&
        payment.payerUserId !== expectedPayerUserId)
    ) {
      throw new NotFoundException('Payment not found')
    }

    const billIds = [...new Set(payment.allocations.map((a) => a.billId))]
    const [loadedBills, cashAccount, profile] = await Promise.all([
      this.bills.findByIds(billIds),
      this.cashAccounts.findById(payment.cashAccountId),
      this.schoolProfile.getProfile(),
    ])

    const billsById = new Map<string, StudentBillRecord>(
      loadedBills.map((bill) => [bill.id, bill]),
    )

    const items: PaymentReceiptItem[] = payment.allocations.map((alloc) => {
      const bill = billsById.get(alloc.billId)
      if (!bill) {
        throw new NotFoundException('Referenced bill not found')
      }
      const billItem = bill.items.find((item) => item.id === alloc.billItemId)
      if (!billItem) {
        throw new NotFoundException('Referenced bill item not found')
      }
      return {
        allocationId: alloc.id,
        billId: bill.id,
        billNumber: bill.billNumber,
        billItemId: billItem.id,
        description: billItem.description,
        amountCents: alloc.amountCents,
        billItemTotalAmountCents: billItem.amountCents,
        billItemPaidAmountCents: billItem.paidAmountCents,
        billItemRemainingAmountCents: computeBillItemRemainingCents(billItem),
      }
    })

    const bills: PaymentReceiptBillSummary[] = billIds.map((billId) => {
      const bill = billsById.get(billId)
      if (!bill) {
        throw new NotFoundException('Referenced bill not found')
      }
      return {
        billId: bill.id,
        billNumber: bill.billNumber,
        totalAmountCents: bill.totalAmountCents,
        waivedAmountCents: bill.waivedAmountCents,
        writtenOffAmountCents: bill.writtenOffAmountCents,
        paidAmountCents: bill.paidAmountCents,
        remainingAmountCents: computeBillRemainingCents(bill),
        status: bill.status,
      }
    })

    const primaryBill = billIds[0] ? billsById.get(billIds[0]) : undefined
    const school: SchoolProfile = {
      name: profile?.name?.trim() || DEFAULT_SCHOOL_NAME,
      email: profile?.email ?? null,
      phone: profile?.phone ?? null,
      nsm: profile?.nsm ?? null,
      npsn: profile?.npsn ?? null,
      address: profile?.address ?? null,
    }

    return {
      school,
      paymentId: payment.id,
      receiptNumber: payment.receiptNumber,
      paymentDate: payment.paymentDate,
      payerUserId: payment.payerUserId,
      payerKind: primaryBill?.payerKind ?? null,
      payerName: primaryBill?.payerNameSnapshot ?? '',
      payerCode: primaryBill?.payerCodeSnapshot ?? '',
      cashAccountId: payment.cashAccountId,
      cashAccountName: cashAccount?.name ?? null,
      paymentMethod: payment.paymentMethod,
      totalAmountCents: payment.totalAmountCents,
      remainingAmountCents: sumCents(bills.map((b) => b.remainingAmountCents)),
      status: payment.status,
      note: payment.note,
      voidReason: payment.voidReason,
      receivedBy: payment.receivedBy,
      journalEntryId: payment.journalEntryId,
      createdAt: payment.createdAt,
      items,
      bills,
    }
  }
}
