import 'reflect-metadata'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { ConfigService } from '@nestjs/config'
import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import type { ApproveBudgetPlanUseCase } from '../../application/use-cases/approve-budget-plan/approve-budget-plan.use-case.js'
import type { CreateBudgetPlanUseCase } from '../../application/use-cases/create-budget-plan/create-budget-plan.use-case.js'
import type { ExportBudgetRealizationUseCase } from '../../application/use-cases/export-budget-realization/export-budget-realization.use-case.js'
import type { GetBudgetPlanUseCase } from '../../application/use-cases/get-budget-plan/get-budget-plan.use-case.js'
import type { GetBudgetRealizationUseCase } from '../../application/use-cases/get-budget-realization/get-budget-realization.use-case.js'
import type { ListBudgetPlansUseCase } from '../../application/use-cases/list-budget-plans/list-budget-plans.use-case.js'
import type { ReviseBudgetPlanUseCase } from '../../application/use-cases/revise-budget-plan/revise-budget-plan.use-case.js'
import type { UpdateBudgetPlanUseCase } from '../../application/use-cases/update-budget-plan/update-budget-plan.use-case.js'
import type {
  BudgetPlanRecord,
  BudgetRealizationReport,
} from '../../domain/entities/budget.entity.js'
import { BudgetRealizationController } from './budget-realization.controller.js'
import { BudgetController } from './budget.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: 'session-1',
  roles: ['TREASURER'],
}

const NOW = new Date('2026-12-01T00:00:00.000Z')

const SAMPLE_PLAN: BudgetPlanRecord = {
  id: 'plan-1',
  academicYearId: 'ay-1',
  name: 'RAPBM 2026/2027',
  startDate: new Date('2026-07-01T00:00:00.000Z'),
  endDate: new Date('2027-06-30T00:00:00.000Z'),
  version: 1,
  status: 'APPROVED',
  approvedBy: ACTOR.id,
  approvedAt: NOW,
  createdBy: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
  lines: [
    {
      id: 'line-1',
      budgetPlanId: 'plan-1',
      fundId: 'fund-1',
      categoryId: 'cat-1',
      plannedAmountCents: 1_500_000_00n,
      note: 'PPDB',
      createdAt: NOW,
      updatedAt: NOW,
      fundCode: 'PPDB',
      fundName: 'PPDB',
      fundKind: 'OPERATIONAL',
      fundRestriction: 'UNRESTRICTED',
      categoryCode: 'PPDB_DAFTAR_ULANG',
      categoryName: 'Daftar Ulang PPDB',
      categoryDirection: 'INFLOW',
    },
  ],
}

const SAMPLE_REALIZATION: BudgetRealizationReport = {
  plan: SAMPLE_PLAN,
  lines: [
    {
      lineId: 'line-1',
      fundId: 'fund-1',
      fundCode: 'PPDB',
      fundName: 'PPDB',
      categoryId: 'cat-1',
      categoryCode: 'PPDB_DAFTAR_ULANG',
      categoryName: 'Daftar Ulang PPDB',
      direction: 'INFLOW',
      plannedAmountCents: 1_500_000_00n,
      realizedAmountCents: 300_000_00n,
      remainingAmountCents: 1_200_000_00n,
      absorptionPercent: 20,
      isOverBudget: false,
      isBudgeted: true,
      note: 'PPDB',
    },
  ],
  unbudgetedLines: [],
  totals: {
    plannedInflowCents: 1_500_000_00n,
    realizedInflowCents: 300_000_00n,
    unbudgetedInflowCents: 0n,
    totalInflowRealizedCents: 300_000_00n,
    inflowRealizationPercent: 20,
    plannedOutflowCents: 0n,
    realizedOutflowCents: 0n,
    unbudgetedOutflowCents: 0n,
    totalOutflowRealizedCents: 0n,
    outflowAbsorptionPercent: null,
    overBudgetCategoriesCount: 0,
  },
}

describe('BudgetController & BudgetRealizationController', () => {
  it('maps list, detail, create, update, approve, revise, realization, and xlsx export', async () => {
    const controller = new BudgetController(
      {
        execute: vi.fn().mockResolvedValue([SAMPLE_PLAN]),
      } as unknown as ListBudgetPlansUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PLAN),
      } as unknown as GetBudgetPlanUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PLAN),
      } as unknown as CreateBudgetPlanUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PLAN),
      } as unknown as UpdateBudgetPlanUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PLAN),
      } as unknown as ApproveBudgetPlanUseCase,
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_PLAN),
      } as unknown as ReviseBudgetPlanUseCase,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const realizationController = new BudgetRealizationController(
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_REALIZATION),
      } as unknown as GetBudgetRealizationUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          buffer: Buffer.from('xlsx'),
          filename: 'realisasi-rapbm-v1.xlsx',
          mimeType:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
      } as unknown as ExportBudgetRealizationUseCase,
    )

    const listed = await controller.list({})
    expect(listed[0].totalPlannedInflow).toBe(1_500_000)

    const detail = await controller.getById('plan-1')
    expect(detail.lines[0].plannedAmount).toBe(1_500_000)

    const created = await controller.create(ACTOR, {
      academicYearId: 'ay-1',
      name: 'RAPBM 2026/2027',
      startDate: '2026-07-01',
      endDate: '2027-06-30',
      lines: [
        {
          fundId: 'fund-1',
          categoryId: 'cat-1',
          plannedAmount: 1_500_000,
          note: 'PPDB',
        },
      ],
    })
    expect(created.id).toBe('plan-1')

    const updated = await controller.update(ACTOR, 'plan-1', { name: 'Edited' })
    expect(updated.id).toBe('plan-1')

    const approved = await controller.approve(ACTOR, 'plan-1')
    expect(approved.status).toBe('APPROVED')

    const revised = await controller.revise(ACTOR, 'plan-1')
    expect(revised.id).toBe('plan-1')

    const realization = await realizationController.getRealization('plan-1')
    expect(realization.totals.realizedInflow).toBe(300_000)

    const res = { set: vi.fn() } as unknown as Response
    const exported = await realizationController.exportRealization(
      'plan-1',
      res,
    )
    expect(exported).toBeInstanceOf(StreamableFile)
    expect(res.set).toHaveBeenCalledWith(
      expect.objectContaining({
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      }),
    )

    const exportPermissions = Reflect.getMetadata(
      PERMISSIONS_KEY,
      BudgetRealizationController.prototype.exportRealization,
    ) as string[]
    expect(exportPermissions).toEqual([
      'finance-budgets.read',
      'finance-reports.export',
    ])
  })
})
