import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type {
  StudentBillItemRecord,
  StudentBillRecord,
} from '../../../bill/domain/entities/bill.entity.js'
import {
  computeBillItemRemainingCents,
  computeBillStatus,
} from '../../../bill/domain/policies/bill.policy.js'
import type {
  BillItemPaidAmountUpdateInput,
  BillPaidAmountUpdateInput,
} from '../../../bill/domain/repositories/bill.repository.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ApiConflictException } from '../../../core/filters/api-exception.js'
import type { PostJournalLineInput } from '../../../ledger/domain/ledger.port.js'
import type { PaymentStatus } from '../../../shared/domain/enums.js'
import {
  assertPositiveCents,
  sumCents,
} from '../../../shared/domain/money.policy.js'
import type {
  StudentPaymentAllocationRecord,
  StudentPaymentRecord,
} from '../entities/payment.entity.js'

export interface PaymentAllocationInput {
  billId: string
  billItemId: string
  amountCents: bigint
}

export interface ResolvedPaymentAllocation {
  bill: StudentBillRecord
  item: StudentBillItemRecord
  amountCents: bigint
}

export interface ValidatedPaymentCreation {
  cashAccount: CashAccount
  payerNameSnapshot: string
  totalAmountCents: bigint
  resolvedAllocations: ResolvedPaymentAllocation[]
  billUpdates: BillPaidAmountUpdateInput[]
}

export function assertValidAllocationInputs(
  allocations: readonly PaymentAllocationInput[],
): void {
  if (allocations.length === 0) {
    throw new BadRequestException('At least one allocation is required')
  }

  const seenItemIds = new Set<string>()
  for (const alloc of allocations) {
    assertPositiveCents(alloc.amountCents, 'amount')
    if (seenItemIds.has(alloc.billItemId)) {
      throw new BadRequestException(
        'Duplicate billItemId in allocations is not allowed',
      )
    }
    seenItemIds.add(alloc.billItemId)
  }
}

export function validateCreatePayment(input: {
  payerUserId: string
  cashAccount: CashAccount | null
  allocations: readonly PaymentAllocationInput[]
  billsById: ReadonlyMap<string, StudentBillRecord>
}): ValidatedPaymentCreation {
  assertValidAllocationInputs(input.allocations)

  if (!input.cashAccount) {
    throw new NotFoundException('Cash account not found')
  }
  if (!input.cashAccount.isActive) {
    throw new BadRequestException('Cash account is inactive')
  }

  const resolvedAllocations: ResolvedPaymentAllocation[] = []
  const deltasByBill = new Map<
    string,
    {
      bill: StudentBillRecord
      billDeltaCents: bigint
      items: BillItemPaidAmountUpdateInput[]
    }
  >()

  for (const alloc of input.allocations) {
    const bill = input.billsById.get(alloc.billId)
    if (!bill) {
      throw new NotFoundException('Bill not found')
    }
    if (bill.status === 'VOIDED') {
      throw new ApiConflictException(
        'BILL_ALREADY_VOIDED',
        'Cannot pay a voided bill',
      )
    }
    if (bill.payerUserId !== input.payerUserId) {
      throw new BadRequestException(
        'All allocated bills must belong to the specified payerUserId',
      )
    }

    const item = bill.items.find(
      (candidate) => candidate.id === alloc.billItemId,
    )
    if (!item) {
      throw new NotFoundException('Bill item not found on the specified bill')
    }
    if (item.isVoided) {
      throw new ApiConflictException(
        'BILL_ALREADY_VOIDED',
        'Cannot pay a voided bill item',
      )
    }

    const remainingCents = computeBillItemRemainingCents(item)
    if (alloc.amountCents > remainingCents) {
      throw new ApiConflictException(
        'OVERPAYMENT_NOT_ALLOWED',
        `Allocation amount exceeds remaining balance on ${item.description}`,
      )
    }

    resolvedAllocations.push({ bill, item, amountCents: alloc.amountCents })

    const existing = deltasByBill.get(bill.id) ?? {
      bill,
      billDeltaCents: 0n,
      items: [],
    }
    existing.billDeltaCents += alloc.amountCents
    existing.items.push({
      billItemId: item.id,
      newPaidAmountCents: item.paidAmountCents + alloc.amountCents,
    })
    deltasByBill.set(bill.id, existing)
  }

  const billUpdates: BillPaidAmountUpdateInput[] = [
    ...deltasByBill.values(),
  ].map(({ bill, billDeltaCents, items }) => {
    const newPaidAmountCents = bill.paidAmountCents + billDeltaCents
    return {
      billId: bill.id,
      newPaidAmountCents,
      newStatus: computeBillStatus({
        status: bill.status,
        totalAmountCents: bill.totalAmountCents,
        waivedAmountCents: bill.waivedAmountCents,
        writtenOffAmountCents: bill.writtenOffAmountCents,
        paidAmountCents: newPaidAmountCents,
      }),
      items,
    }
  })

  return {
    cashAccount: input.cashAccount,
    payerNameSnapshot: resolvedAllocations[0].bill.payerNameSnapshot,
    totalAmountCents: sumCents(
      resolvedAllocations.map((alloc) => alloc.amountCents),
    ),
    resolvedAllocations,
    billUpdates,
  }
}

export function buildBillPaymentJournalLines(input: {
  cashCoaAccountId: string
  allocations: readonly ResolvedPaymentAllocation[]
}): PostJournalLineInput[] {
  const lines: PostJournalLineInput[] = []
  for (const alloc of input.allocations) {
    const memo = `${alloc.bill.billNumber} - ${alloc.item.description}`
    lines.push({
      accountId: input.cashCoaAccountId,
      fundId: alloc.item.fundId,
      categoryId: alloc.item.categoryId,
      debitCents: alloc.amountCents,
      creditCents: 0n,
      memo,
    })
    lines.push({
      accountId: alloc.item.receivableCoaId,
      fundId: alloc.item.fundId,
      categoryId: null,
      debitCents: 0n,
      creditCents: alloc.amountCents,
      memo,
    })
  }
  return lines
}

export function assertProofAttachablePaymentStatus(
  status: PaymentStatus,
): void {
  if (status === 'VOIDED') {
    throw new ApiConflictException(
      'PAYMENT_ALREADY_VOIDED',
      'Cannot attach proof file to a VOIDED payment',
    )
  }
}

export function assertPaymentVoidable(payment: StudentPaymentRecord): void {
  if (payment.status === 'VOIDED') {
    throw new ApiConflictException(
      'PAYMENT_ALREADY_VOIDED',
      'Payment is already voided',
    )
  }
}

export function buildVoidPaymentBillUpdates(
  billsById: ReadonlyMap<string, StudentBillRecord>,
  allocations: readonly StudentPaymentAllocationRecord[],
): BillPaidAmountUpdateInput[] {
  const deltasByBill = new Map<
    string,
    {
      bill: StudentBillRecord
      billDeltaCents: bigint
      items: BillItemPaidAmountUpdateInput[]
    }
  >()

  for (const alloc of allocations) {
    const bill = billsById.get(alloc.billId)
    if (!bill) {
      throw new NotFoundException('Referenced bill not found')
    }
    const item = bill.items.find(
      (candidate) => candidate.id === alloc.billItemId,
    )
    if (!item) {
      throw new NotFoundException('Referenced bill item not found')
    }

    const newItemPaidAmountCents = item.paidAmountCents - alloc.amountCents
    if (newItemPaidAmountCents < 0n) {
      throw new ConflictException(
        'Cannot void payment: bill item paid amount would become negative',
      )
    }

    const existing = deltasByBill.get(bill.id) ?? {
      bill,
      billDeltaCents: 0n,
      items: [],
    }
    existing.billDeltaCents += alloc.amountCents
    existing.items.push({
      billItemId: item.id,
      newPaidAmountCents: newItemPaidAmountCents,
    })
    deltasByBill.set(bill.id, existing)
  }

  return [...deltasByBill.values()].map(({ bill, billDeltaCents, items }) => {
    const newPaidAmountCents = bill.paidAmountCents - billDeltaCents
    if (newPaidAmountCents < 0n) {
      throw new ConflictException(
        'Cannot void payment: bill paid amount would become negative',
      )
    }
    return {
      billId: bill.id,
      newPaidAmountCents,
      newStatus: computeBillStatus({
        status: bill.status,
        totalAmountCents: bill.totalAmountCents,
        waivedAmountCents: bill.waivedAmountCents,
        writtenOffAmountCents: bill.writtenOffAmountCents,
        paidAmountCents: newPaidAmountCents,
      }),
      items,
    }
  })
}
