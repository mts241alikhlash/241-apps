import { ConflictException, NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { ReviseBudgetPlanUseCase } from './revise-budget-plan.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')
const ACTOR_ID = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'

function makePlan(
  status: BudgetPlanRecord['status'] = 'APPROVED',
): BudgetPlanRecord {
  return {
    id: 'plan-v1',
    academicYearId: 'ay-1',
    name: 'RAPBM 2026/2027',
    startDate: START,
    endDate: END,
    version: 1,
    status,
    approvedBy: ACTOR_ID,
    approvedAt: NOW,
    createdBy: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    lines: [
      {
        id: 'line-1',
        budgetPlanId: 'plan-v1',
        fundId: 'fund-1',
        categoryId: 'cat-1',
        plannedAmountCents: 300_000_00n,
        note: 'Listrik',
        createdAt: NOW,
        updatedAt: NOW,
        fundCode: 'SPP',
        fundName: 'SPP',
        fundKind: 'OPERATIONAL',
        fundRestriction: 'UNRESTRICTED',
        categoryCode: 'ATK',
        categoryName: 'ATK',
        categoryDirection: 'OUTFLOW',
      },
    ],
  }
}

describe('ReviseBudgetPlanUseCase', () => {
  it('clones an APPROVED plan into next version DRAFT and rejects non-APPROVED or missing plans', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const repo = {
      withTransaction: vi.fn((fn: (t: LedgerTx) => Promise<BudgetPlanRecord>) =>
        fn(tx),
      ),
      acquireAcademicYearLock: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn().mockResolvedValue(makePlan('APPROVED')),
      findMaxVersionByAcademicYear: vi.fn().mockResolvedValue(1),
      createDraft: vi.fn((input) =>
        Promise.resolve({
          ...makePlan('DRAFT'),
          id: input.id,
          version: input.version,
          approvedBy: null,
          approvedAt: null,
        }),
      ),
    } as unknown as IBudgetPlanRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new ReviseBudgetPlanUseCase(repo, auditLog)
    const revised = await useCase.execute({ id: 'plan-v1', actorId: ACTOR_ID })
    expect(revised.version).toBe(2)
    expect(revised.status).toBe('DRAFT')
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-budgets.manage' }),
    )

    vi.mocked(repo.findById).mockResolvedValue(makePlan('DRAFT'))
    await expect(
      useCase.execute({ id: 'plan-v1', actorId: ACTOR_ID }),
    ).rejects.toThrow(ConflictException)

    vi.mocked(repo.findById).mockResolvedValue(null)
    await expect(
      useCase.execute({ id: 'missing', actorId: ACTOR_ID }),
    ).rejects.toThrow(NotFoundException)
  })
})
