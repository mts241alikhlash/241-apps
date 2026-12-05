import { Injectable, NotFoundException } from '@nestjs/common'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import {
  assertFundMutableOnSystem,
  type FundWithBalance,
} from '../../../domain/entities/fund.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'

export interface SetFundStatusInput {
  id: string
  isActive: boolean
}

@Injectable()
export class SetFundStatusUseCase {
  constructor(
    private readonly funds: IFundRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(input: SetFundStatusInput): Promise<FundWithBalance> {
    const existing = await this.funds.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Fund not found')
    }
    assertFundMutableOnSystem(existing, { isActive: input.isActive })

    const updated = await this.funds.setStatus(input.id, input.isActive)
    const snapshot = await this.ledger.getBalancesSnapshot([], [updated.id])
    return {
      ...updated,
      cashBalanceCents: snapshot.fundCashBalances.get(updated.id) ?? 0n,
    }
  }
}
