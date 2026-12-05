import { Injectable } from '@nestjs/common'
import type { StudentRef } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { StudentSavingsAccountRecord } from '../../../domain/entities/savings.entity.js'
import {
  ISavingsRepository,
  type SavingsAccountSortKey,
  type SavingsAccountsListMeta,
  type SortOrder,
} from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'

export interface ListSavingsAccountsInput {
  page?: number
  limit?: number
  sortBy?: SavingsAccountSortKey
  sortOrder?: SortOrder
  search?: string
  isActive?: boolean
}

export interface EnrichedStudentSavingsAccount extends StudentSavingsAccountRecord {
  studentId: string | null
  studentNis: string | null
  studentName: string | null
}

export interface ListSavingsAccountsResult {
  data: EnrichedStudentSavingsAccount[]
  meta: SavingsAccountsListMeta
}

@Injectable()
export class ListSavingsAccountsUseCase {
  constructor(
    private readonly savings: ISavingsRepository,
    private readonly refs: SavingsReferenceService,
  ) {}

  async execute(
    input: ListSavingsAccountsInput,
  ): Promise<ListSavingsAccountsResult> {
    const page = input.page ?? 1
    const limit = input.limit ?? 10
    const sortBy = input.sortBy ?? 'updatedAt'
    const sortOrder = input.sortOrder ?? 'desc'
    const search = input.search?.trim()

    let searchMatchedByUserId: Map<string, StudentRef> | null = null
    let userIdsFilter: string[] | undefined

    if (search) {
      const searched = await this.refs.searchStudentsByQuery(search)
      if (searched.userIds.length === 0) {
        const totalSavingsLiabilityCents =
          await this.savings.sumTotalLiability()
        return {
          data: [],
          meta: {
            page,
            limit,
            total: 0,
            totalPages: 0,
            totalSavingsLiabilityCents,
          },
        }
      }
      searchMatchedByUserId = searched.byUserId
      userIdsFilter = searched.userIds
    }

    const pageResult = await this.savings.findPaginatedAccounts({
      page,
      limit,
      sortBy,
      sortOrder,
      userIds: userIdsFilter,
      isActive: input.isActive,
    })

    const byUserId =
      searchMatchedByUserId ??
      (await this.refs.resolveStudentsByUserIds(
        pageResult.data.map((account) => account.userId),
      ))

    return {
      data: pageResult.data.map((account) => {
        const student = byUserId.get(account.userId)
        return {
          ...account,
          studentId: student?.id ?? null,
          studentNis: student?.nis ?? null,
          studentName: student?.fullName ?? null,
        }
      }),
      meta: pageResult.meta,
    }
  }
}
