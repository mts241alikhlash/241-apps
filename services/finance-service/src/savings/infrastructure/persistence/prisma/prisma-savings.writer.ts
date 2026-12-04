import type { Prisma } from '../../../../generated/prisma/client.js'
import {
  centsToDecimalString,
  parseRupiahToCents,
} from '../../../../shared/domain/money.policy.js'
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import { computeSavingsRunningBalances } from '../../../domain/policies/savings.policy.js'
import type {
  CreateSavingsTransactionRepoInput,
  VoidSavingsTransactionRepoInput,
} from '../../../domain/repositories/savings.repository.js'
import { toStudentSavingsTransactionRecord } from './prisma-savings.mapper.js'

async function recalculatePostedBalances(
  client: Prisma.TransactionClient,
  savingsAccountId: string,
): Promise<void> {
  const postedRows = await client.studentSavingsTransaction.findMany({
    where: { savingsAccountId, status: 'POSTED' },
    orderBy: [{ transactionDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  })

  const { changedUpdates, finalBalanceCents } = computeSavingsRunningBalances(
    postedRows.map((row) => ({
      id: row.id,
      type: row.type,
      amountCents: parseRupiahToCents(row.amount.toString()),
      balanceAfterCents: parseRupiahToCents(row.balanceAfter.toString()),
    })),
  )

  for (const update of changedUpdates) {
    await client.studentSavingsTransaction.update({
      where: { id: update.id },
      data: { balanceAfter: centsToDecimalString(update.balanceAfterCents) },
    })
  }

  await client.studentSavingsAccount.update({
    where: { id: savingsAccountId },
    data: { currentBalance: centsToDecimalString(finalBalanceCents) },
  })
}

export async function insertSavingsTransactionAndRecalculate(
  client: Prisma.TransactionClient,
  input: CreateSavingsTransactionRepoInput,
): Promise<StudentSavingsTransactionRecord> {
  const created = await client.studentSavingsTransaction.create({
    data: {
      id: input.id,
      slipNumber: input.slipNumber,
      savingsAccountId: input.savingsAccountId,
      transactionDate: input.transactionDate,
      type: input.type,
      cashAccountId: input.cashAccountId,
      amount: centsToDecimalString(input.amountCents),
      balanceAfter: centsToDecimalString(input.balanceAfterCents),
      note: input.note,
      status: 'POSTED',
      processedBy: input.processedBy,
      journalEntryId: input.journalEntryId,
    },
  })

  await recalculatePostedBalances(client, input.savingsAccountId)

  const latest = await client.studentSavingsTransaction.findUniqueOrThrow({
    where: { id: created.id },
  })
  return toStudentSavingsTransactionRecord(latest)
}

export async function voidSavingsTransactionAndRecalculate(
  client: Prisma.TransactionClient,
  input: VoidSavingsTransactionRepoInput,
): Promise<StudentSavingsTransactionRecord> {
  await client.studentSavingsTransaction.update({
    where: { id: input.id },
    data: {
      status: 'VOIDED',
      voidReason: input.voidReason,
    },
  })

  await recalculatePostedBalances(client, input.savingsAccountId)

  const latest = await client.studentSavingsTransaction.findUniqueOrThrow({
    where: { id: input.id },
  })
  return toStudentSavingsTransactionRecord(latest)
}
