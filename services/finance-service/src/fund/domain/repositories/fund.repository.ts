import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { FundKind, FundRestriction } from '../../../shared/domain/enums.js'
import type { Fund, FundUsage } from '../entities/fund.entity.js'

export interface ListFundsFilter {
  isActive?: boolean
  kind?: FundKind
  restriction?: FundRestriction
}

export interface CreateFundRepoInput {
  code: string
  name: string
  restriction: FundRestriction
  kind: FundKind
  description: string | null
  sortOrder: number
  isActive: boolean
}

export interface UpdateFundRepoInput {
  code?: string
  name?: string
  restriction?: FundRestriction
  kind?: FundKind
  description?: string | null
  sortOrder?: number
  isActive?: boolean
}

export abstract class IFundRepository {
  abstract findAll(filter?: ListFundsFilter): Promise<Fund[]>
  abstract findById(id: string, tx?: LedgerTx): Promise<Fund | null>
  abstract findByIds(ids: readonly string[], tx?: LedgerTx): Promise<Fund[]>
  abstract findByCode(code: string, tx?: LedgerTx): Promise<Fund | null>
  abstract create(input: CreateFundRepoInput): Promise<Fund>
  abstract update(id: string, input: UpdateFundRepoInput): Promise<Fund>
  abstract setStatus(id: string, isActive: boolean): Promise<Fund>
  abstract softDelete(id: string): Promise<void>
  abstract getUsage(id: string): Promise<FundUsage>
}
