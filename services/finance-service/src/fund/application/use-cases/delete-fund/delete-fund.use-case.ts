import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { assertSystemFundDeletable } from '../../../domain/entities/fund.entity.js'
import { IFundRepository } from '../../../domain/repositories/fund.repository.js'

@Injectable()
export class DeleteFundUseCase {
  constructor(private readonly funds: IFundRepository) {}

  async execute(id: string): Promise<void> {
    const existing = await this.funds.findById(id)
    if (!existing) {
      throw new NotFoundException('Fund not found')
    }
    assertSystemFundDeletable(existing)

    const usage = await this.funds.getUsage(id)
    if (
      usage.hasCategories ||
      usage.hasJournalLines ||
      usage.hasCashTransactions ||
      usage.hasCashTransfers ||
      usage.hasFundTransfers
    ) {
      throw new ConflictException(
        'Fund is in use and cannot be deleted; deactivate it instead',
      )
    }

    await this.funds.softDelete(id)
  }
}
