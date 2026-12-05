import { Injectable } from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import { IAccountRepository } from '../../../account/domain/repositories/account.repository.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../cash-account/domain/repositories/cash-account.repository.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import { IFundRepository } from '../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../fund/domain/repositories/transaction-category.repository.js'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import {
  PPDB_FUND_CODE,
  pickDefaultPpdbInflowCategory,
  validateAdmissionPostingTargets,
} from '../../domain/policies/admission-integration.policy.js'
import {
  validatePayrollExpenseAccount,
  validateRecoveryAccount,
} from '../../domain/policies/payroll-integration.policy.js'

export interface AdmissionImportRefs {
  cashAccount: CashAccount
  ppdbFund: Fund
  ppdbCategory: TransactionCategory
}

@Injectable()
export class IntegrationReferenceService {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
    private readonly accounts: IAccountRepository,
  ) {}

  async loadAdmissionImportRefs(
    cashAccountId: string,
    tx: LedgerTx,
  ): Promise<AdmissionImportRefs> {
    const [cashAccount, ppdbFund] = await Promise.all([
      this.cashAccounts.findById(cashAccountId, tx),
      this.funds.findByCode(PPDB_FUND_CODE, tx),
    ])
    const targets = validateAdmissionPostingTargets({ cashAccount, ppdbFund })
    const inflowCategories = await this.categories.findAllByFund(
      targets.ppdbFund.id,
      { direction: 'INFLOW', isActive: true },
      tx,
    )
    const ppdbCategory = pickDefaultPpdbInflowCategory(
      inflowCategories,
      targets.ppdbFund.id,
    )
    return {
      cashAccount: targets.cashAccount,
      ppdbFund: targets.ppdbFund,
      ppdbCategory,
    }
  }

  async findCashAccountById(
    id: string,
    tx: LedgerTx,
  ): Promise<CashAccount | null> {
    return this.cashAccounts.findById(id, tx)
  }

  async findFundsByIds(
    ids: readonly string[],
    tx: LedgerTx,
  ): Promise<Map<string, Fund>> {
    const rows = await this.funds.findByIds(ids, tx)
    return new Map(rows.map((fund) => [fund.id, fund]))
  }

  async loadPayrollContraAccount(
    code: string,
    isRecovery: boolean,
    tx: LedgerTx,
  ): Promise<Account> {
    const account = await this.accounts.findByCode(code, tx)
    return isRecovery
      ? validateRecoveryAccount(account, code)
      : validatePayrollExpenseAccount(account, code)
  }

  async loadActiveCategoriesByFundIds(
    fundIds: readonly string[],
    tx: LedgerTx,
  ): Promise<Map<string, TransactionCategory[]>> {
    const uniqueFundIds = [...new Set(fundIds)]
    const entries = await Promise.all(
      uniqueFundIds.map(async (fundId) => {
        const rows = await this.categories.findAllByFund(
          fundId,
          { isActive: true },
          tx,
        )
        return [fundId, rows] as const
      }),
    )
    return new Map(entries)
  }
}
