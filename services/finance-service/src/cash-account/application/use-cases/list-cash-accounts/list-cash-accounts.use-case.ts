import { Injectable } from '@nestjs/common'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccountType } from '../../../../shared/domain/enums.js'
import type { CashAccountWithBalance } from '../../../domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'

export interface ListCashAccountsInput {
  type?: CashAccountType
  isActive?: boolean
}

@Injectable()
export class ListCashAccountsUseCase {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(
    input: ListCashAccountsInput,
  ): Promise<CashAccountWithBalance[]> {
    const accounts = await this.cashAccounts.findAll({
      type: input.type,
      isActive: input.isActive,
    })
    if (accounts.length === 0) return []

    const snapshot = await this.ledger.getBalancesSnapshot(
      accounts.map((account) => account.id),
      [],
    )
    return accounts.map((account) => ({
      ...account,
      balanceCents: snapshot.cashAccountBalances.get(account.id) ?? 0n,
    }))
  }
}
