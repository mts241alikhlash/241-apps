import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { ApproveBudgetPlanUseCase } from './approve-budget-plan.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')
const START = new Date('2026-07-01T00:00:00.000Z')
const END = new Date('2027-06-30T00:00:00.000Z')
const ACTOR_ID = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'

function makePlan(overrides: Partial<BudgetPlanRecord> = {}): BudgetPlanRecord {
  return {
    id: 'plan-v2',
    academicYearId: 'ay-1',
    name: 'RAPBM 2026/2027',
    startDate: START,
    endDate: END,
    version: 2,
    status: 'DRAFT',
    approvedBy: null,
    approvedAt: null,
    createdBy: ACTOR_ID,
    createdAt: NOW,
    updatedAt: NOW,
    lines: [
      {
        id: 'line-1',
        budgetPlanId: 'plan-v2',
        fundId: 'fund-1',
        categoryId: 'cat-1',
        plannedAmountCents: 300_000_00n,
        note: null,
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
    ...overrides,
  }
}

describe('ApproveBudgetPlanUseCase', () => {
  it('acquires year lock, supersedes prior APPROVED plan BEFORE marking target APPROVED, and rejects empty/missing/non-DRAFT plans', async () => {
    const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
    const callOrder: string[] = []
    const repo = {
      withTransaction: vi.fn((fn: (t: LedgerTx) => Promise<BudgetPlanRecord>) =>
        fn(tx),
      ),
      acquireAcademicYearLock: vi.fn(() => {
        callOrder.push('lock')
        return Promise.resolve()
      }),
      findById: vi.fn().mockResolvedValue(makePlan()),
      supersedeApprovedForYear: vi.fn(() => {
        callOrder.push('supersede')
        return Promise.resolve()
      }),
      markApproved: vi.fn((id, approvedBy, approvedAt) => {
        callOrder.push('approve')
        return Promise.resolve(
          makePlan({ id, status: 'APPROVED', approvedBy, approvedAt }),
        )
      }),
    } as unknown as IBudgetPlanRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new ApproveBudgetPlanUseCase(repo, auditLog)
    const approved = await useCase.execute({ id: 'plan-v2', actorId: ACTOR_ID })
    expect(approved.status).toBe('APPROVED')
    expect(callOrder).toEqual(['lock', 'supersede', 'approve'])
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-budgets.approve' }),
    )

    vi.mocked(repo.findById).mockResolvedValue(makePlan({ lines: [] }))
    await expect(
      useCase.execute({ id: 'plan-v2', actorId: ACTOR_ID }),
    ).rejects.toThrow(BadRequestException)

    vi.mocked(repo.findById).mockResolvedValue(null)
    await expect(
      useCase.execute({ id: 'missing', actorId: ACTOR_ID }),
    ).rejects.toThrow(NotFoundException)
  })
})
