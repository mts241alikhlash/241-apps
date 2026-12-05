import { Injectable } from '@nestjs/common'
import type { AccountType } from '../../../../shared/domain/enums.js'
import type { Account } from '../../../domain/entities/account.entity.js'
import { IAccountRepository } from '../../../domain/repositories/account.repository.js'

export interface ListAccountsInput {
  type?: AccountType
  isPosting?: boolean
  isActive?: boolean
  search?: string
}

@Injectable()
export class ListAccountsUseCase {
  constructor(private readonly accounts: IAccountRepository) {}

  async execute(input: ListAccountsInput): Promise<Account[]> {
    return this.accounts.findAll({
      type: input.type,
      isPosting: input.isPosting,
      isActive: input.isActive,
      search: input.search?.trim() || undefined,
    })
  }
}
