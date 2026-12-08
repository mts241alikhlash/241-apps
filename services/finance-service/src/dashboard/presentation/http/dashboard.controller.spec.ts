import { ConfigService } from '@nestjs/config'
import type { GetDashboardUseCase } from '../../application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardController } from './dashboard.controller.js'

describe('DashboardController', () => {
  it('maps dashboard domain output including dailyReceipts, alumni split, and activity recaps to DTO numbers', async () => {
    const getDashboard = {
      execute: vi.fn().mockResolvedValue({
        totalCashBalanceCents: 1_500_000_00n,
        totalFundCashBalanceCents: 1_500_000_00n,
        pendingApprovalCount: 2,
        totalReceivablesCents: 1_350_000_00n,
        overdueReceivablesCents: 150_000_00n,
        activeStudentReceivablesCents: 950_000_00n,
        alumniReceivablesCents: 400_000_00n,
        alumniReceivableCount: 3,
        resolvedAcademicYearId: '11111111-1111-4111-8111-111111111101',
        totalSavingsLiabilityCents: 450_000_00n,
        activeBudgetAbsorptionPercent: 42.5,
        overBudgetCategoriesCount: 1,
        dailyReceipts: {
          date: '2026-12-07',
          sppCents: 200_000_00n,
          ppdbCents: 500_000_00n,
          savingsCents: 100_000_00n,
          otherCents: 50_000_00n,
          totalCents: 850_000_00n,
        },
        activityRecapsByClass: [
          {
            classLabel: 'VII-A',
            gradeLevel: 7,
            feeTypeId: 'ft-1',
            feeTypeCode: 'SPP_BULANAN',
            feeTypeName: 'SPP Bulanan',
            fundCode: 'SPP',
            billedAmountCents: 300_000_00n,
            paidAmountCents: 150_000_00n,
            remainingAmountCents: 150_000_00n,
            progressPercent: 50,
            payerCount: 2,
          },
        ],
        cashAccounts: [
          {
            id: 'ca-1',
            code: 'KAS_TUNAI',
            name: 'Kas Tunai',
            type: 'CASH',
            isDefault: true,
            isActive: true,
            balanceCents: 1_500_000_00n,
          },
        ],
        funds: [
          {
            id: 'f-1',
            code: 'SPP',
            name: 'SPP & Operasional',
            restriction: 'UNRESTRICTED',
            kind: 'OPERATIONAL',
            isActive: true,
            cashBalanceCents: 1_500_000_00n,
          },
        ],
        monthlySeries: [
          {
            month: '2026-12',
            year: 2026,
            monthNumber: 12,
            inflowCents: 500_000_00n,
            outflowCents: 200_000_00n,
            netCents: 300_000_00n,
          },
        ],
      }),
    } as unknown as GetDashboardUseCase

    const controller = new DashboardController(
      getDashboard,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )
    const dto = await controller.getDashboard({
      year: 2026,
      date: '2026-12-07',
      academicYearId: 'ALL',
    })

    expect(dto.totalCashBalance).toBe(1_500_000)
    expect(dto.activeStudentReceivables).toBe(950_000)
    expect(dto.alumniReceivables).toBe(400_000)
    expect(dto.alumniReceivableCount).toBe(3)
    expect(dto.resolvedAcademicYearId).toBe(
      '11111111-1111-4111-8111-111111111101',
    )
    expect(dto.dailyReceipts).toEqual({
      date: '2026-12-07',
      spp: 200_000,
      ppdb: 500_000,
      savings: 100_000,
      other: 50_000,
      total: 850_000,
    })
    expect(dto.activityRecapsByClass).toEqual([
      {
        classLabel: 'VII-A',
        gradeLevel: 7,
        feeTypeId: 'ft-1',
        feeTypeCode: 'SPP_BULANAN',
        feeTypeName: 'SPP Bulanan',
        fundCode: 'SPP',
        billedAmount: 300_000,
        paidAmount: 150_000,
        remainingAmount: 150_000,
        progressPercent: 50,
        payerCount: 2,
      },
    ])
  })
})
