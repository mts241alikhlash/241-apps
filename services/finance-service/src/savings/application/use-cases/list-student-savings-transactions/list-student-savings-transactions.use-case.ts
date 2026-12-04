import { Injectable, NotFoundException } from '@nestjs/common'
import type { PaginationMeta } from '@mts241alikhlash/nest-core/domain'
import type {
  SavingsTxStatus,
  SavingsTxType,
} from '../../../../shared/domain/enums.js'
import type { StudentSavingsTransactionRecord } from '../../../domain/entities/savings.entity.js'
import {
  ISavingsRepository,
  type SavingsTxSortKey,
  type SortOrder,
} from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'

export interface ListStudentSavingsTransactionsInput {
  userId: string
  page?: number
  limit?: number
  sortBy?: SavingsTxSortKey
  sortOrder?: SortOrder
  type?: SavingsTxType
  status?: SavingsTxStatus
  fromDate?: Date
  toDate?: Date
}

export interface StudentSavingsTransactionsMeta extends PaginationMeta {
  accountId: string | null
  userId: string
  studentId: string | null
  studentNis: string | null
  studentName: string | null
  currentBalanceCents: bigint
  isActive: boolean
}

export interface ListStudentSavingsTransactionsResult {
  data: StudentSavingsTransactionRecord[]
  meta: StudentSavingsTransactionsMeta
}

@Injectable()
export class ListStudentSavingsTransactionsUseCase {
  constructor(
    private readonly savings: ISavingsRepository,
    private readonly refs: SavingsReferenceService,
  ) {}

  async execute(
    input: ListStudentSavingsTransactionsInput,
  ): Promise<ListStudentSavingsTransactionsResult> {
    const page = input.page ?? 1
    const limit = input.limit ?? 10
    const sortBy = input.sortBy ?? 'transactionDate'
    const sortOrder = input.sortOrder ?? 'desc'

    const [account, student] = await Promise.all([
      this.savings.findAccountByUserId(input.userId),
      this.refs.findOptionalStudentByUserId(input.userId),
    ])

    if (!account && !student) {
      throw new NotFoundException('Student savings account not found')
    }

    if (!account) {
      return {
        data: [],
        meta: {
          page,
          limit,
          total: 0,
          totalPages: 0,
          accountId: null,
          userId: input.userId,
          studentId: student?.id ?? null,
          studentNis: student?.nis ?? null,
          studentName: student?.fullName ?? null,
          currentBalanceCents: 0n,
          isActive: true,
        },
      }
    }

    const result = await this.savings.findPaginatedTransactions({
      savingsAccountId: account.id,
      page,
      limit,
      sortBy,
      sortOrder,
      type: input.type,
      status: input.status,
      fromDate: input.fromDate,
      toDate: input.toDate,
    })

    return {
      data: result.data,
      meta: {
        ...result.meta,
        accountId: account.id,
        userId: account.userId,
        studentId: student?.id ?? null,
        studentNis: student?.nis ?? null,
        studentName: student?.fullName ?? null,
        currentBalanceCents: account.currentBalanceCents,
        isActive: account.isActive,
      },
    }
  }
}
