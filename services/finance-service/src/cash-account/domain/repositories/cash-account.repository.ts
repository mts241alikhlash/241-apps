import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { CashAccountType } from '../../../shared/domain/enums.js'
import type { CashAccount } from '../entities/cash-account.entity.js'

export interface ListCashAccountsFilter {
  type?: CashAccountType
  isActive?: boolean
}

export interface CreateCashAccountRepoInput {
  code: string
  name: string
  type: CashAccountType
  bankName: string | null
  accountNumber: string | null
  accountHolder: string | null
  coaAccountId: string
  isDefault: boolean
  isActive: boolean
}

export interface UpdateCashAccountRepoInput {
  code?: string
  name?: string
  type?: CashAccountType
  bankName?: string | null
  accountNumber?: string | null
  accountHolder?: string | null
  isDefault?: boolean
  isActive?: boolean
}

export abstract class ICashAccountRepository {
  abstract findAll(filter?: ListCashAccountsFilter): Promise<CashAccount[]>
  abstract findById(id: string, tx?: LedgerTx): Promise<CashAccount | null>
  abstract findByCode(code: string, tx?: LedgerTx): Promise<CashAccount | null>
  abstract findByCoaAccountId(
    coaAccountId: string,
    tx?: LedgerTx,
  ): Promise<CashAccount | null>
  abstract create(
    input: CreateCashAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<CashAccount>
  abstract update(
    id: string,
    input: UpdateCashAccountRepoInput,
    tx?: LedgerTx,
  ): Promise<CashAccount>
  abstract setStatus(id: string, isActive: boolean): Promise<CashAccount>
}
