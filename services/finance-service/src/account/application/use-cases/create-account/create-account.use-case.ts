import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import type {
  AccountType,
  FundRestriction,
  NormalBalance,
} from '../../../../shared/domain/enums.js'
import {
  type Account,
  defaultNormalBalanceFor,
} from '../../../domain/entities/account.entity.js'
import { IAccountRepository } from '../../../domain/repositories/account.repository.js'

export interface CreateAccountInput {
  code: string
  name: string
  type: AccountType
  normalBalance?: NormalBalance
  restriction?: FundRestriction | null
  parentId?: string | null
  isPosting?: boolean
  isActive?: boolean
}

@Injectable()
export class CreateAccountUseCase {
  constructor(private readonly accounts: IAccountRepository) {}

  async execute(input: CreateAccountInput): Promise<Account> {
    const code = input.code.trim()
    const name = input.name.trim()
    if (!code || !name) {
      throw new BadRequestException('Account code and name are required')
    }

    const existing = await this.accounts.findByCode(code)
    if (existing) {
      throw new ConflictException(`Account code ${code} already exists`)
    }

    const parentId = input.parentId ?? null
    if (parentId) {
      const parent = await this.accounts.findById(parentId)
      if (!parent) {
        throw new NotFoundException('Parent account not found')
      }
      if (parent.isPosting) {
        throw new BadRequestException(
          'Parent account must be a non-posting header account',
        )
      }
      if (parent.type !== input.type) {
        throw new BadRequestException(
          'Child account type must match parent account type',
        )
      }
    }

    return this.accounts.create({
      code,
      name,
      type: input.type,
      normalBalance: input.normalBalance ?? defaultNormalBalanceFor(input.type),
      restriction: input.restriction ?? null,
      parentId,
      isPosting: input.isPosting ?? true,
      isActive: input.isActive ?? true,
    })
  }
}
