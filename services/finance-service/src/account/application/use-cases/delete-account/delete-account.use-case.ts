import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { assertSystemAccountDeletable } from '../../../domain/entities/account.entity.js'
import { IAccountRepository } from '../../../domain/repositories/account.repository.js'

@Injectable()
export class DeleteAccountUseCase {
  constructor(private readonly accounts: IAccountRepository) {}

  async execute(id: string): Promise<void> {
    const existing = await this.accounts.findById(id)
    if (!existing) {
      throw new NotFoundException('Account not found')
    }
    assertSystemAccountDeletable(existing)

    const usage = await this.accounts.getUsage(id)
    if (
      usage.hasChildren ||
      usage.hasCashAccount ||
      usage.hasCategories ||
      usage.hasJournalLines
    ) {
      throw new ConflictException(
        'Account is in use and cannot be deleted; deactivate it instead',
      )
    }

    await this.accounts.softDelete(id)
  }
}
