import { NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../../fund/domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { BudgetLineValidatorService } from '../../services/budget-line-validator.service.js'
import { UpdateBudgetPlanUseCase } from './update-budget-plan.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')
const FUND_SPP_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'
const CAT_OUT_ID = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
const ACTOR_ID = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'

const FUND_SPP: Fund = {
  id: FUND_SPP_ID,
  code: 'SPP',
  name: 'SPP & Operasional',
  restriction: 'UNRESTRICTED',
  kind: 'OPERATIONAL',
  description: null,
  isSystem: false,
  isActive: true,
  sortOrder: 1,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const CAT_OUT: TransactionCategory = {
  id: CAT_OUT_ID,
  fundId: FUND_SPP_ID,
  code: 'OPERASIONAL_UTILITAS',
  name: 'Listrik & Internet',
  direction: 'OUTFLOW',
  scope: 'EXTERNAL',
  coaAccountId: 'coa-5106',
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

function makePlan(
  status: BudgetPlanRecord['status'] = 'DRAFT',
): BudgetPlanRecord {
  return {
    id: 'plan-1',
    academicYearId: 'ay-1',
    name: 'RAPBM 2026/2027',
    startDate: START,
    endDate: END,
    version: 1,
    status,
    approvedBy: null,
    approvedAt: null,
    createdBy: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    lines: [],
  }
}

describe('UpdateBudgetPlanUseCase', () => {
  it('updates DRAFT plan and rejects non-DRAFT or missing plan', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const repo = {
      withTransaction: vi.fn((fn: (t: LedgerTx) => Promise<BudgetPlanRecord>) =>
        fn(tx),
      ),
      acquireAcademicYearLock: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn().mockResolvedValue(makePlan('DRAFT')),
      updateDraft: vi.fn().mockResolvedValue({
        ...makePlan('DRAFT'),
        name: 'RAPBM Revisi Draft',
      }),
    } as unknown as IBudgetPlanRepository
    const funds = {
      findByIds: vi.fn().mockResolvedValue([FUND_SPP]),
    } as unknown as IFundRepository
    const categories = {
      findById: vi.fn().mockResolvedValue(CAT_OUT),
    } as unknown as ITransactionCategoryRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new UpdateBudgetPlanUseCase(
      repo,
      new BudgetLineValidatorService(funds, categories),
      auditLog,
    )

    const updated = await useCase.execute('plan-1', {
      name: '  RAPBM Revisi Draft  ',
      lines: [
        {
          fundId: FUND_SPP_ID,
          categoryId: CAT_OUT_ID,
          plannedAmountCents: 400_000_00n,
        },
      ],
      actorId: ACTOR_ID,
    })
    expect(updated.name).toBe('RAPBM Revisi Draft')
    expect(auditLog.create).toHaveBeenCalled()

    vi.mocked(repo.findById).mockResolvedValue(makePlan('APPROVED'))
    await expect(
      useCase.execute('plan-1', { name: 'Blocked', actorId: ACTOR_ID }),
    ).rejects.toMatchObject({ code: 'BUDGET_PLAN_NOT_DRAFT' })

    vi.mocked(repo.findById).mockResolvedValue(null)
    await expect(
      useCase.execute('missing', { name: 'Missing', actorId: ACTOR_ID }),
    ).rejects.toThrow(NotFoundException)
  })
})
