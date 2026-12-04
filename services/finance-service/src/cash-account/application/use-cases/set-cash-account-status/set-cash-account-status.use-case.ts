import { Injectable, NotFoundException } from '@nestjs/common'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccountWithBalance } from '../../../domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'

export interface SetCashAccountStatusInput {
  id: string
  isActive: boolean
}

@Injectable()
export class SetCashAccountStatusUseCase {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(
    input: SetCashAccountStatusInput,
  ): Promise<CashAccountWithBalance> {
    const existing = await this.cashAccounts.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Cash account not found')
    }

    const updated = await this.cashAccounts.setStatus(input.id, input.isActive)
    const snapshot = await this.ledger.getBalancesSnapshot([updated.id], [])
    return {
      ...updated,
      balanceCents: snapshot.cashAccountBalances.get(updated.id) ?? 0n,
    }
  }
}
