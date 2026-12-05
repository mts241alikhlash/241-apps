import { ConflictException } from '@nestjs/common'
import { Prisma } from '../../../../generated/prisma/client.js'
import { centsToDecimalString } from '../../../../shared/domain/money.policy.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type {
  BillPaidAmountUpdateInput,
  CreateBillAdjustmentRepoInput,
  CreateBillRepoInput,
  VoidBillRepoInput,
} from '../../../domain/repositories/bill.repository.js'
import { BILL_INCLUDE, toStudentBillRecord } from './prisma-bill.mapper.js'

function isMonthlyUniqueViolation(
  error: Prisma.PrismaClientKnownRequestError,
): boolean {
  const target = error.meta?.target
  if (
    typeof target === 'string' &&
    target.includes('student_bill_items_monthly_unique')
  ) {
    return true
  }
  if (
    Array.isArray(target) &&
    target.includes('payer_user_id') &&
    target.includes('fee_type_id') &&
    target.includes('period_year') &&
    target.includes('period_month')
  ) {
    return true
  }
  const adapterError = error.meta?.driverAdapterError as
    | {
        cause?: {
          constraint?: { fields?: string[] }
          originalMessage?: string
        }
      }
    | undefined
  const fields = adapterError?.cause?.constraint?.fields
  if (
    Array.isArray(fields) &&
    fields.includes('payer_user_id') &&
    fields.includes('fee_type_id') &&
    fields.includes('period_year') &&
    fields.includes('period_month')
  ) {
    return true
  }
  return (
    adapterError?.cause?.originalMessage?.includes(
      'student_bill_items_monthly_unique',
    ) === true || error.message.includes('student_bill_items_monthly_unique')
  )
}

export async function insertBill(
  client: Prisma.TransactionClient,
  input: CreateBillRepoInput,
): Promise<StudentBillRecord> {
  const baseTime = Date.now()
  try {
    const created = await client.studentBill.create({
      data: {
        id: input.id,
        billNumber: input.billNumber,
        payerUserId: input.payerUserId,
        payerKind: input.payerKind,
        payerNameSnapshot: input.payerNameSnapshot,
        payerCodeSnapshot: input.payerCodeSnapshot,
        admissionApplicationId: input.admissionApplicationId,
        studentId: input.studentId,
        academicYearId: input.academicYearId,
        semesterId: input.semesterId,
        periodYear: input.periodYear,
        periodMonth: input.periodMonth,
        issueDate: input.issueDate,
        dueDate: input.dueDate,
        isOpeningBalance: input.isOpeningBalance,
        feePackageId: input.feePackageId,
        totalAmount: centsToDecimalString(input.totalAmountCents),
        waivedAmount: centsToDecimalString(input.waivedAmountCents),
        writtenOffAmount: centsToDecimalString(0n),
        paidAmount: centsToDecimalString(0n),
        status: input.status,
        maxInstallmentSemesters: input.maxInstallmentSemesters,
        note: input.note,
        issueJournalEntryId: input.issueJournalEntryId,
        createdBy: input.createdBy,
        items: {
          create: input.items.map((item, index) => ({
            id: item.id,
            payerUserId: item.payerUserId,
            feeTypeId: item.feeTypeId,
            fundId: item.fundId,
            categoryId: item.categoryId,
            receivableCoaId: item.receivableCoaId,
            revenueCoaId: item.revenueCoaId,
            description: item.description,
            periodYear: item.periodYear,
            periodMonth: item.periodMonth,
            amount: centsToDecimalString(item.amountCents),
            waivedAmount: centsToDecimalString(item.waivedAmountCents),
            writtenOffAmount: centsToDecimalString(0n),
            paidAmount: centsToDecimalString(0n),
            isVoided: false,
            createdAt: new Date(baseTime + index),
          })),
        },
        ...(input.adjustments.length > 0 && {
          adjustments: {
            create: input.adjustments.map((adj, index) => ({
              id: adj.id,
              billItemId: adj.billItemId,
              kind: adj.kind,
              amount: centsToDecimalString(adj.amountCents),
              reason: adj.reason,
              approvedBy: adj.approvedBy,
              journalEntryId: adj.journalEntryId,
              createdAt: new Date(baseTime + index),
            })),
          },
        }),
      },
      include: BILL_INCLUDE,
    })
    return toStudentBillRecord(created)
  } catch (error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      isMonthlyUniqueViolation(error)
    ) {
      throw new ConflictException(
        'A bill already exists for this payer, fee type, and period',
      )
    }
    throw error
  }
}

export async function insertAdjustmentAndUpdateBill(
  client: Prisma.TransactionClient,
  input: CreateBillAdjustmentRepoInput,
): Promise<StudentBillRecord> {
  await client.studentBillAdjustment.create({
    data: {
      id: input.id,
      billId: input.billId,
      billItemId: input.billItemId,
      kind: input.kind,
      amount: centsToDecimalString(input.amountCents),
      reason: input.reason,
      approvedBy: input.approvedBy,
      journalEntryId: input.journalEntryId,
    },
  })

  await client.studentBillItem.update({
    where: { id: input.billItemId },
    data: {
      waivedAmount: centsToDecimalString(input.newItemWaivedAmountCents),
      writtenOffAmount: centsToDecimalString(
        input.newItemWrittenOffAmountCents,
      ),
    },
  })

  const updated = await client.studentBill.update({
    where: { id: input.billId },
    data: {
      waivedAmount: centsToDecimalString(input.newBillWaivedAmountCents),
      writtenOffAmount: centsToDecimalString(
        input.newBillWrittenOffAmountCents,
      ),
      status: input.newBillStatus,
    },
    include: BILL_INCLUDE,
  })

  return toStudentBillRecord(updated)
}

export async function voidBillRecord(
  client: Prisma.TransactionClient,
  input: VoidBillRepoInput,
): Promise<StudentBillRecord> {
  await client.studentBillItem.updateMany({
    where: { billId: input.id },
    data: { isVoided: true },
  })

  const updated = await client.studentBill.update({
    where: { id: input.id },
    data: {
      status: 'VOIDED',
      voidReason: input.voidReason,
    },
    include: BILL_INCLUDE,
  })

  return toStudentBillRecord(updated)
}

export async function applyBillPaidAmounts(
  client: Prisma.TransactionClient,
  updates: readonly BillPaidAmountUpdateInput[],
): Promise<StudentBillRecord[]> {
  const results: StudentBillRecord[] = []
  for (const update of updates) {
    for (const item of update.items) {
      await client.studentBillItem.update({
        where: { id: item.billItemId },
        data: { paidAmount: centsToDecimalString(item.newPaidAmountCents) },
      })
    }
    const updated = await client.studentBill.update({
      where: { id: update.billId },
      data: {
        paidAmount: centsToDecimalString(update.newPaidAmountCents),
        status: update.newStatus,
      },
      include: BILL_INCLUDE,
    })
    results.push(toStudentBillRecord(updated))
  }
  return results
}
