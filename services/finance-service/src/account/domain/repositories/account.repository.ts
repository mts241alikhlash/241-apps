import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type {
  AccountType,
  FundRestriction,
  NormalBalance,
} from '../../../shared/domain/enums.js'
import type { Account, AccountUsage } from '../entities/account.entity.js'

export interface ListAccountsFilter {
  type?: AccountType
  isPosting?: boolean
  isActive?: boolean
  search?: string
}

export interface CreateAccountRepoInput {
  code: string
  name: string
  type: AccountType
  normalBalance: NormalBalance
  restriction: FundRestriction | null
  parentId: string | null
  isPosting: boolean
  isActive: boolean
}

export interface UpdateAccountRepoInput {
  code?: string
  name?: string
  type?: AccountType
  normalBalance?: NormalBalance
  restriction?: FundRestriction | null
  parentId?: string | null
  isPosting?: boolean
  isActive?: boolean
}

export abstract class IAccountRepository {
  abstract findAll(filter?: ListAccountsFilter): Promise<Account[]>
  abstract findById(id: string, tx?: LedgerTx): Promise<Account | null>
  abstract findByIds(ids: readonly string[], tx?: LedgerTx): Promise<Account[]>
  abstract findByCode(code: string, tx?: LedgerTx): Promise<Account | null>
  abstract create(
    input: CreateAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<Account>
  abstract update(
    id: string,
    input: UpdateAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<Account>
  abstract setStatus(id: string, isActive: boolean): Promise<Account>
  abstract softDelete(id: string): Promise<void>
  abstract allocateCashPostingAccount(
    name: string,
    tx?: LedgerTx,
  ): Promise<Account>
  abstract wouldCreateCycle(
    accountId: string,
    candidateParentId: string,
  ): Promise<boolean>
  abstract getUsage(id: string): Promise<AccountUsage>
}
