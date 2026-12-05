import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { ListBudgetPlansUseCase } from './list-budget-plans.use-case.js'

const NOW = new Date('2026-12-01T00:00:00.000Z')

const PLAN: BudgetPlanRecord = {
  id: 'plan-1',
  academicYearId: 'ay-1',
  name: 'RAPBM 2026/2027',
  startDate: new Date('2026-07-01T00:00:00.000Z'),
  endDate: new Date('2027-06-30T00:00:00.000Z'),
  version: 1,
  status: 'DRAFT',
  approvedBy: null,
  approvedAt: null,
  createdBy: 'u-1',
  createdAt: NOW,
  updatedAt: NOW,
  lines: [],
}

describe('ListBudgetPlansUseCase', () => {
  it('forwards academicYearId and status filters to repository', async () => {
    const findAll = vi.fn().mockResolvedValue([PLAN])
    const useCase = new ListBudgetPlansUseCase({
      findAll,
    } as unknown as IBudgetPlanRepository)

    const result = await useCase.execute({
      academicYearId: 'ay-1',
      status: 'DRAFT',
    })

    expect(result).toEqual([PLAN])
    expect(findAll).toHaveBeenCalledWith({
      academicYearId: 'ay-1',
      status: 'DRAFT',
    })
  })
})
