import { NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { TransactionCategory } from '../../../../fund/domain/entities/transaction-category.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ITransactionCategoryRepository } from '../../../../fund/domain/repositories/transaction-category.repository.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { BudgetLineValidatorService } from '../../services/budget-line-validator.service.js'
import { CreateBudgetPlanUseCase } from './create-budget-plan.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')
const AY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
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

describe('CreateBudgetPlanUseCase', () => {
  it('validates academicYearId, locks academicYearId, allocates next version, and writes audit log', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const repo = {
      withTransaction: vi.fn((fn: (t: LedgerTx) => Promise<BudgetPlanRecord>) =>
        fn(tx),
      ),
      acquireAcademicYearLock: vi.fn().mockResolvedValue(undefined),
      findMaxVersionByAcademicYear: vi.fn().mockResolvedValue(1),
      createDraft: vi.fn((input) =>
        Promise.resolve({
          id: input.id,
          academicYearId: input.academicYearId,
          name: input.name,
          startDate: input.startDate,
          endDate: input.endDate,
          version: input.version,
          status: 'DRAFT',
          approvedBy: null,
          approvedAt: null,
          createdBy: input.createdBy,
          createdAt: NOW,
          updatedAt: NOW,
          lines: input.lines.map(
            (line: {
              id: string
              fundId: string
              categoryId: string
              plannedAmountCents: bigint
              note: string | null
            }) => ({
              id: line.id,
              budgetPlanId: input.id,
              fundId: line.fundId,
              categoryId: line.categoryId,
              plannedAmountCents: line.plannedAmountCents,
              note: line.note,
              createdAt: NOW,
              updatedAt: NOW,
              fundCode: FUND_SPP.code,
              fundName: FUND_SPP.name,
              fundKind: FUND_SPP.kind,
              fundRestriction: FUND_SPP.restriction,
              categoryCode: CAT_OUT.code,
              categoryName: CAT_OUT.name,
              categoryDirection: CAT_OUT.direction,
            }),
          ),
        }),
      ),
    } as unknown as IBudgetPlanRepository

    const academicLookup: IAcademicLookupPort = {
      activeAcademicYear: vi.fn(),
      listAcademicYears: vi
        .fn()
        .mockResolvedValue([{ id: AY_ID, name: '2026/2027' }]),
      listSemesters: vi.fn(),
      listGrades: vi.fn(),
      listClassrooms: vi.fn(),
    }

    const funds = {
      findByIds: vi.fn().mockResolvedValue([FUND_SPP]),
    } as unknown as IFundRepository
    const categories = {
      findById: vi.fn().mockResolvedValue(CAT_OUT),
    } as unknown as ITransactionCategoryRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new CreateBudgetPlanUseCase(
      repo,
      academicLookup,
      new BudgetLineValidatorService(funds, categories),
      auditLog,
    )

    const created = await useCase.execute({
      academicYearId: AY_ID,
      name: '  RAPBM 2026/2027  ',
      startDate: START,
      endDate: END,
      lines: [
        {
          fundId: FUND_SPP_ID,
          categoryId: CAT_OUT_ID,
          plannedAmountCents: 300_000_00n,
          note: '  Listrik  ',
        },
      ],
      actorId: ACTOR_ID,
    })

    expect(created.version).toBe(2)
    expect(created.name).toBe('RAPBM 2026/2027')
    expect(repo.acquireAcademicYearLock).toHaveBeenCalledWith(AY_ID, tx)
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-budgets.manage' }),
    )

    vi.mocked(academicLookup.listAcademicYears).mockResolvedValueOnce([])
    await expect(
      useCase.execute({
        academicYearId: AY_ID,
        name: 'RAPBM',
        startDate: START,
        endDate: END,
        lines: [
          {
            fundId: FUND_SPP_ID,
            categoryId: CAT_OUT_ID,
            plannedAmountCents: 300_000_00n,
          },
        ],
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)
  })
})
