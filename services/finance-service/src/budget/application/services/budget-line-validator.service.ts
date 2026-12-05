import { Injectable } from '@nestjs/common'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../fund/domain/entities/transaction-category.entity.js'
import { IFundRepository } from '../../../fund/domain/repositories/fund.repository.js'
import { ITransactionCategoryRepository } from '../../../fund/domain/repositories/transaction-category.repository.js'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import {
  type BudgetLineDraftInput,
  type NormalizedBudgetLineInput,
  validateResolvedBudgetLines,
} from '../../domain/policies/budget.policy.js'

@Injectable()
export class BudgetLineValidatorService {
  constructor(
    private readonly funds: IFundRepository,
    private readonly categories: ITransactionCategoryRepository,
  ) {}

  async validateAndNormalize(
    lines: readonly BudgetLineDraftInput[],
    tx?: LedgerTx,
  ): Promise<NormalizedBudgetLineInput[]> {
    const fundIds = [...new Set(lines.map((line) => line.fundId))]
    const categoryIds = [...new Set(lines.map((line) => line.categoryId))]

    const [fundRows, categoryRows] = await Promise.all([
      this.funds.findByIds(fundIds, tx),
      Promise.all(
        categoryIds.map((categoryId) =>
          this.categories.findById(categoryId, tx),
        ),
      ),
    ])

    const fundsById = new Map<string, Fund>(
      fundRows.map((fund) => [fund.id, fund]),
    )
    const categoriesById = new Map<string, TransactionCategory>()
    for (const category of categoryRows) {
      if (category) {
        categoriesById.set(category.id, category)
      }
    }

    return validateResolvedBudgetLines(lines, fundsById, categoriesById)
  }
}
