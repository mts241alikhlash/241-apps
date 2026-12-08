import { Injectable } from '@nestjs/common'
import type { CashAccount } from '../../../../cash-account/domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'

@Injectable()
export class ListMeBankAccountsUseCase {
  constructor(private readonly cashAccounts: ICashAccountRepository) {}

  async execute(): Promise<CashAccount[]> {
    const accounts = await this.cashAccounts.findAll({
      type: 'BANK',
      isActive: true,
    })
    return [...accounts].sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1
      return a.name.localeCompare(b.name)
    })
  }
}
