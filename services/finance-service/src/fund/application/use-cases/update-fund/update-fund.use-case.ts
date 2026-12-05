import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type {
  FundKind,
  FundRestriction,
} from '../../../../shared/domain/enums.js'
import {
  assertFundMutableOnSystem,
  type FundWithBalance,
} from '../../../domain/entities/fund.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'

export interface UpdateFundInput {
  code?: string
  name?: string
  restriction?: FundRestriction
  kind?: FundKind
  description?: string | null
  sortOrder?: number
  isActive?: boolean
}

@Injectable()
export class UpdateFundUseCase {
  constructor(
    private readonly funds: IFundRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(id: string, input: UpdateFundInput): Promise<FundWithBalance> {
    const existing = await this.funds.findById(id)
    if (!existing) {
      throw new NotFoundException('Fund not found')
    }

    const code = input.code?.trim()
    const name = input.name?.trim()
    if (code?.length === 0) {
      throw new BadRequestException('Fund code cannot be empty')
    }
    if (name?.length === 0) {
      throw new BadRequestException('Fund name cannot be empty')
    }

    assertFundMutableOnSystem(existing, {
      code,
      kind: input.kind,
      restriction: input.restriction,
      isActive: input.isActive,
    })

    if (!existing.isSystem && input.kind === 'SAVINGS') {
      throw new BadRequestException(
        'Operational funds cannot be converted to SAVINGS',
      )
    }

    if (code !== undefined && code !== existing.code) {
      const duplicate = await this.funds.findByCode(code)
      if (duplicate) {
        throw new ConflictException(`Fund code ${code} already exists`)
      }
    }

    if (
      input.restriction !== undefined &&
      input.restriction !== existing.restriction
    ) {
      const usage = await this.funds.getUsage(id)
      if (usage.hasJournalLines) {
        throw new ConflictException(
          'Cannot change restriction on a fund with posted journal entries',
        )
      }
    }

    const description =
      input.description === undefined
        ? undefined
        : input.description === null
          ? null
          : input.description.trim() || null

    const updated = await this.funds.update(id, {
      code,
      name,
      restriction: input.restriction,
      kind: input.kind,
      description,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    })
    const snapshot = await this.ledger.getBalancesSnapshot([], [updated.id])
    return {
      ...updated,
      cashBalanceCents: snapshot.fundCashBalances.get(updated.id) ?? 0n,
    }
  }
}
