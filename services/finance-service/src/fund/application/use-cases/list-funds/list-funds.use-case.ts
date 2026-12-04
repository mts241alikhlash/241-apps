import { Injectable } from '@nestjs/common'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type {
  FundKind,
  FundRestriction,
} from '../../../../shared/domain/enums.js'
import type { FundWithBalance } from '../../../domain/entities/fund.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'

export interface ListFundsInput {
  isActive?: boolean
  kind?: FundKind
  restriction?: FundRestriction
}

@Injectable()
export class ListFundsUseCase {
  constructor(
    private readonly funds: IFundRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(input: ListFundsInput): Promise<FundWithBalance[]> {
    const rows = await this.funds.findAll({
      isActive: input.isActive,
      kind: input.kind,
      restriction: input.restriction,
    })
    if (rows.length === 0) return []

    const snapshot = await this.ledger.getBalancesSnapshot(
      [],
      rows.map((row) => row.id),
    )
    return rows.map((row) => ({
      ...row,
      cashBalanceCents: snapshot.fundCashBalances.get(row.id) ?? 0n,
    }))
  }
}
