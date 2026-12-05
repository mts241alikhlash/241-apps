import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  CategoryDirection,
  CategoryScope,
} from '../../../shared/domain/enums.js'
import type { TransactionCategory } from '../entities/transaction-category.entity.js'

export interface ListCategoriesFilter {
  direction?: CategoryDirection
  scope?: CategoryScope
  isActive?: boolean
}

export interface CreateCategoryRepoInput {
  fundId: string
  code: string
  name: string
  direction: CategoryDirection
  scope: CategoryScope
  coaAccountId: string
  isActive: boolean
}

export interface UpdateCategoryRepoInput {
  code?: string
  name?: string
  direction?: CategoryDirection
  scope?: CategoryScope
  coaAccountId?: string
  isActive?: boolean
}

export abstract class ITransactionCategoryRepository {
  abstract findAllByFund(
    fundId: string,
    filter?: ListCategoriesFilter,
    tx?: LedgerTx,
  ): Promise<TransactionCategory[]>
  abstract findById(
    id: string,
    tx?: LedgerTx,
  ): Promise<TransactionCategory | null>
  abstract findByIdInFund(
    id: string,
    fundId: string,
  ): Promise<TransactionCategory | null>
  abstract findByCodeInFund(
    fundId: string,
    code: string,
  ): Promise<TransactionCategory | null>
  abstract create(input: CreateCategoryRepoInput): Promise<TransactionCategory>
  abstract update(
    id: string,
    input: UpdateCategoryRepoInput,
  ): Promise<TransactionCategory>
  abstract setStatus(
    id: string,
    isActive: boolean,
  ): Promise<TransactionCategory>
}
