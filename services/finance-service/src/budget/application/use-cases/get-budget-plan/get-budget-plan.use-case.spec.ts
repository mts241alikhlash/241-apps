import { NotFoundException } from '@nestjs/common'
import type { BudgetPlanRecord } from '../../../domain/entities/budget.entity.js'
import type { IBudgetPlanRepository } from '../../../domain/repositories/budget-plan.repository.js'
import { GetBudgetPlanUseCase } from './get-budget-plan.use-case.js'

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

describe('GetBudgetPlanUseCase', () => {
  it('returns plan by id and throws 404 when missing', async () => {
    const findById = vi
      .fn()
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce(null)
    const useCase = new GetBudgetPlanUseCase({
      findById,
    } as unknown as IBudgetPlanRepository)

    await expect(useCase.execute('plan-1')).resolves.toEqual(PLAN)
    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundException)
  })
})
