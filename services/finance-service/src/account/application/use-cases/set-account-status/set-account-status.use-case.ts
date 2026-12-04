import { Injectable, NotFoundException } from '@nestjs/common'
import {
  type Account,
  assertAccountMutableOnSystem,
} from '../../../domain/entities/account.entity.js'
import { IAccountRepository } from '../../../domain/repositories/account.repository.js'

export interface SetAccountStatusInput {
  id: string
  isActive: boolean
}

@Injectable()
export class SetAccountStatusUseCase {
  constructor(private readonly accounts: IAccountRepository) {}

  async execute(input: SetAccountStatusInput): Promise<Account> {
    const existing = await this.accounts.findById(input.id)
    if (!existing) {
      throw new NotFoundException('Account not found')
    }
    assertAccountMutableOnSystem(existing, { isActive: input.isActive })
    return this.accounts.setStatus(input.id, input.isActive)
  }
}
