import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common'
import type {
  FundKind,
  FundRestriction,
} from '../../../../shared/domain/enums.js'
import type { FundWithBalance } from '../../../domain/entities/fund.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'

export interface CreateFundInput {
  code: string
  name: string
  restriction: FundRestriction
  kind?: FundKind
  description?: string | null
  sortOrder?: number
  isActive?: boolean
}

@Injectable()
export class CreateFundUseCase {
  constructor(private readonly funds: IFundRepository) {}

  async execute(input: CreateFundInput): Promise<FundWithBalance> {
    if (input.kind === 'SAVINGS') {
      throw new BadRequestException(
        'Cannot create SAVINGS fund; only the system TABUNGAN fund is allowed',
      )
    }

    const code = input.code.trim()
    const name = input.name.trim()
    if (!code || !name) {
      throw new BadRequestException('Fund code and name are required')
    }

    const existing = await this.funds.findByCode(code)
    if (existing) {
      throw new ConflictException(`Fund code ${code} already exists`)
    }

    const description = input.description?.trim() || null
    const created = await this.funds.create({
      code,
      name,
      restriction: input.restriction,
      kind: 'OPERATIONAL',
      description,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
    })
    return { ...created, cashBalanceCents: 0n }
  }
}
