import { ConfigService } from '@nestjs/config'
import type { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import type { IBudgetSummaryPort } from '../../../../budget/domain/repositories/budget-summary.port.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import type { IDashboardQueryRepository } from '../../../domain/repositories/dashboard-query.repository.js'
import { GetDashboardUseCase } from './get-dashboard.use-case.js'

function createBaseDeps() {
  const cashAccounts = {
    findAll: vi.fn().mockResolvedValue([
      {
        id: 'ca-1',
        code: 'KAS_TUNAI',
        name: 'Kas Tunai',
        type: 'CASH',
        bankName: null,
        accountNumber: null,
        accountHolder: null,
        coaAccountId: 'coa-1101',
        isDefault: true,
        isActive: true,
        deletedAt: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      },
      {
        id: 'ca-2',
        code: 'BANK_BSI',
        name: 'Bank BSI',
        type: 'BANK',
        bankName: 'BSI',
        accountNumber: '123456',
        accountHolder: 'MTs 241',
        coaAccountId: 'coa-1102',
        isDefault: false,
        isActive: true,
        deletedAt: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      },
    ]),
  } as unknown as ICashAccountRepository

  const funds = {
    findAll: vi.fn().mockResolvedValue([
      {
        id: 'fund-spp',
        code: 'SPP',
        name: 'SPP & Operasional',
        restriction: 'UNRESTRICTED',
        kind: 'OPERATIONAL',
        description: null,
        isSystem: false,
        isActive: true,
        sortOrder: 1,
        deletedAt: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      },
      {
        id: 'fund-ujian',
        code: 'UJIAN',
        name: 'Ujian',
        restriction: 'RESTRICTED',
        kind: 'OPERATIONAL',
        description: null,
        isSystem: false,
        isActive: true,
        sortOrder: 2,
        deletedAt: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-01T00:00:00Z'),
      },
    ]),
  } as unknown as IFundRepository

  const ledger = {
    getBalancesSnapshot: vi.fn().mockResolvedValue({
      cashAccountBalances: new Map([
        ['ca-1', 1_000_000_00n],
        ['ca-2', 2_500_000_00n],
      ]),
      fundCashBalances: new Map([
        ['fund-spp', 2_000_000_00n],
        ['fund-ujian', 1_500_000_00n],
      ]),
    }),
  } as unknown as ILedgerPort

  const dashboardRepo = {
    getPendingApprovalCount: vi.fn().mockResolvedValue(3),
    getMonthlyCashFlows: vi.fn().mockResolvedValue([
      {
        month: '2026-12',
        inflowCents: 900_000_00n,
        outflowCents: 350_000_00n,
      },
    ]),
    getDailyReceiptSources: vi.fn().mockResolvedValue({
      paymentAllocations: [
        {
          feeTypeCode: 'SPP_BULANAN',
          fundCode: 'SPP',
          categoryCode: 'UANG_SPP',
          amountCents: 150_000_00n,
        },
        {
          feeTypeCode: 'PPDB_GEDUNG',
          fundCode: 'PPDB',
          categoryCode: 'GEDUNG_PPDB',
          amountCents: 500_000_00n,
        },
        {
          feeTypeCode: 'LDKS',
          fundCode: 'KEGIATAN',
          categoryCode: 'IURAN_KEGIATAN',
          amountCents: 250_000_00n,
        },
        {
          feeTypeCode: 'PAT',
          fundCode: 'UJIAN',
          categoryCode: 'UANG_UJIAN',
          amountCents: 100_000_00n,
        },
      ],
      cashInflows: [
        {
          fundCode: 'SPP',
          categoryCode: 'UANG_SPP',
          amountCents: 50_000_00n,
        },
        {
          fundCode: 'PPDB',
          categoryCode: 'PENDAFTARAN_PPDB',
          amountCents: 100_000_00n,
        },
        {
          fundCode: 'INFAQ',
          categoryCode: 'INFAQ_UMUM',
          amountCents: 75_000_00n,
        },
      ],
      admissionImportNetCents: 200_000_00n,
      savingsDepositsCents: 125_000_00n,
    }),
    getOpenReceivablesByPayer: vi.fn().mockResolvedValue([
      {
        payerUserId: 'u-active-1',
        payerKind: 'STUDENT',
        remainingAmountCents: 750_000_00n,
      },
      {
        payerUserId: 'u-applicant-1',
        payerKind: 'APPLICANT',
        remainingAmountCents: 200_000_00n,
      },
      {
        payerUserId: 'u-alumni-1',
        payerKind: 'STUDENT',
        remainingAmountCents: 400_000_00n,
      },
    ]),
    getBillItemRecapRows: vi.fn().mockResolvedValue([
      {
        payerUserId: 'u-active-1',
        payerKind: 'STUDENT',
        feeTypeId: 'ft-spp',
        feeTypeCode: 'SPP_BULANAN',
        feeTypeName: 'SPP Bulanan',
        fundCode: 'SPP',
        billedAmountCents: 300_000_00n,
        paidAmountCents: 150_000_00n,
      },
      {
        payerUserId: 'u-applicant-1',
        payerKind: 'APPLICANT',
        feeTypeId: 'ft-ppdb',
        feeTypeCode: 'PPDB_GEDUNG',
        feeTypeName: 'Bangunan / Gedung PPDB',
        fundCode: 'PPDB',
        billedAmountCents: 900_000_00n,
        paidAmountCents: 700_000_00n,
      },
      {
        payerUserId: 'u-alumni-1',
        payerKind: 'STUDENT',
        feeTypeId: 'ft-spp',
        feeTypeCode: 'SPP_BULANAN',
        feeTypeName: 'SPP Bulanan',
        fundCode: 'SPP',
        billedAmountCents: 400_000_00n,
        paidAmountCents: 0n,
      },
    ]),
  } as unknown as IDashboardQueryRepository

  const billReads = {
    getReceivablesSummary: vi.fn().mockResolvedValue({
      totalReceivablesCents: 1_350_000_00n,
      overdueReceivablesCents: 150_000_00n,
    }),
  } as unknown as IBillReadPort

  const savings = {
    sumTotalLiability: vi.fn().mockResolvedValue(450_000_00n),
  } as unknown as ISavingsRepository

  const budgetSummary: IBudgetSummaryPort = {
    getActiveSummary: vi.fn().mockResolvedValue({
      activeBudgetPlanId: 'plan-1',
      activeBudgetAbsorptionPercent: 42.5,
      overBudgetCategoriesCount: 1,
    }),
  }

  const academicLookup = {
    activeAcademicYear: vi
      .fn()
      .mockResolvedValue({ id: 'ay-active', name: '2026/2027' }),
    listAcademicYears: vi.fn(),
    listSemesters: vi.fn().mockResolvedValue([
      {
        id: 'sem-1',
        academicYearId: 'ay-active',
        academicYearName: '2026/2027',
        typeId: null,
        typeName: 'Ganjil',
        isActive: true,
        startDate: '2026-07-01',
        endDate: '2026-12-31',
        sequence: 1,
      },
    ]),
    listGrades: vi.fn(),
    listClassrooms: vi.fn().mockResolvedValue([
      {
        id: 'cls-7a',
        code: '7A',
        name: 'VII-A',
        gradeId: 'g-7',
        academicYearId: 'ay-active',
        capacity: 32,
        gradeLevel: 7,
        gradeName: 'Kelas VII',
      },
    ]),
  } as unknown as IAcademicLookupPort

  const studentLookup = {
    searchStudents: vi.fn().mockResolvedValue([
      {
        id: 's-1',
        userId: 'u-active-1',
        nis: '241001',
        nisn: '001',
        status: 'ACTIVE',
        gradeId: 'g-7',
        gradeName: 'Kelas VII',
        fullName: 'Ahmad',
      },
      {
        id: 's-2',
        userId: 'u-alumni-1',
        nis: '240001',
        nisn: '002',
        status: 'GRADUATED',
        gradeId: 'g-9',
        gradeName: 'Kelas IX',
        fullName: 'Alumni 2025',
      },
    ]),
    findStudentIdByUserId: vi.fn(),
    listByIds: vi.fn(),
    searchEnrollments: vi.fn().mockResolvedValue([
      {
        id: 'enr-1',
        studentId: 's-1',
        classroomId: 'cls-7a',
        semesterId: 'sem-1',
        status: 'ACTIVE',
        studentUserId: 'u-active-1',
        studentNis: '241001',
        studentNisn: '001',
        studentName: 'Ahmad',
      },
    ]),
  } as unknown as IStudentLookupPort

  const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })

  return {
    cashAccounts,
    funds,
    ledger,
    dashboardRepo,
    billReads,
    savings,
    budgetSummary,
    academicLookup,
    studentLookup,
    config,
  }
}

describe('GetDashboardUseCase', () => {
  it('computes non-overlapping dailyReceipts (incl. ADMISSION_IMPORT), active vs alumni receivables, and class x activity recaps', async () => {
    const deps = createBaseDeps()
    const useCase = new GetDashboardUseCase(
      deps.cashAccounts,
      deps.funds,
      deps.ledger,
      deps.dashboardRepo,
      deps.billReads,
      deps.savings,
      deps.budgetSummary,
      deps.academicLookup,
      deps.studentLookup,
      deps.config,
    )

    const result = await useCase.execute({
      year: 2026,
      date: new Date('2026-12-07T00:00:00.000Z'),
    })

    expect(result.totalCashBalanceCents).toBe(3_500_000_00n)
    expect(result.pendingApprovalCount).toBe(3)
    expect(result.totalReceivablesCents).toBe(1_350_000_00n)
    expect(result.overdueReceivablesCents).toBe(150_000_00n)
    expect(result.activeStudentReceivablesCents).toBe(950_000_00n)
    expect(result.alumniReceivablesCents).toBe(400_000_00n)
    expect(result.alumniReceivableCount).toBe(1)
    expect(result.resolvedAcademicYearId).toBe('ay-active')

    expect(result.dailyReceipts).toEqual({
      date: '2026-12-07',
      sppCents: 200_000_00n,
      ppdbCents: 800_000_00n,
      savingsCents: 125_000_00n,
      otherCents: 425_000_00n,
      totalCents: 1_550_000_00n,
    })
    expect(result.dailyReceipts.totalCents).toBe(
      result.dailyReceipts.sppCents +
        result.dailyReceipts.ppdbCents +
        result.dailyReceipts.savingsCents +
        result.dailyReceipts.otherCents,
    )

    expect(result.activityRecapsByClass).toEqual([
      {
        classLabel: 'VII-A',
        gradeLevel: 7,
        feeTypeId: 'ft-spp',
        feeTypeCode: 'SPP_BULANAN',
        feeTypeName: 'SPP Bulanan',
        fundCode: 'SPP',
        billedAmountCents: 300_000_00n,
        paidAmountCents: 150_000_00n,
        remainingAmountCents: 150_000_00n,
        progressPercent: 50,
        payerCount: 1,
      },
      {
        classLabel: 'Pendaftar PSB',
        gradeLevel: null,
        feeTypeId: 'ft-ppdb',
        feeTypeCode: 'PPDB_GEDUNG',
        feeTypeName: 'Bangunan / Gedung PPDB',
        fundCode: 'PPDB',
        billedAmountCents: 900_000_00n,
        paidAmountCents: 700_000_00n,
        remainingAmountCents: 200_000_00n,
        progressPercent: 77.78,
        payerCount: 1,
      },
      {
        classLabel: 'Alumni',
        gradeLevel: null,
        feeTypeId: 'ft-spp',
        feeTypeCode: 'SPP_BULANAN',
        feeTypeName: 'SPP Bulanan',
        fundCode: 'SPP',
        billedAmountCents: 400_000_00n,
        paidAmountCents: 0n,
        remainingAmountCents: 400_000_00n,
        progressPercent: 0,
        payerCount: 1,
      },
    ])
  })

  it('supports case-insensitive academicYearId=ALL/all across all years without calling activeAcademicYear', async () => {
    const deps = createBaseDeps()
    const useCase = new GetDashboardUseCase(
      deps.cashAccounts,
      deps.funds,
      deps.ledger,
      deps.dashboardRepo,
      deps.billReads,
      deps.savings,
      deps.budgetSummary,
      deps.academicLookup,
      deps.studentLookup,
      deps.config,
    )

    const result = await useCase.execute({ year: 2026, academicYearId: 'all' })

    expect(result.resolvedAcademicYearId).toBeNull()
    expect(deps.dashboardRepo.getBillItemRecapRows).toHaveBeenCalledWith(
      undefined,
    )
  })

  it('returns core dashboard data fail-soft when student-service and academic-service throw', async () => {
    const deps = createBaseDeps()
    vi.mocked(deps.academicLookup.activeAcademicYear).mockRejectedValue(
      new Error('academic-service down'),
    )
    vi.mocked(deps.academicLookup.listSemesters).mockRejectedValue(
      new Error('academic-service down'),
    )
    vi.mocked(deps.academicLookup.listClassrooms).mockRejectedValue(
      new Error('academic-service down'),
    )
    vi.mocked(deps.studentLookup.searchStudents).mockRejectedValue(
      new Error('student-service down'),
    )

    const useCase = new GetDashboardUseCase(
      deps.cashAccounts,
      deps.funds,
      deps.ledger,
      deps.dashboardRepo,
      deps.billReads,
      deps.savings,
      deps.budgetSummary,
      deps.academicLookup,
      deps.studentLookup,
      deps.config,
    )

    const result = await useCase.execute({ year: 2026 })

    expect(result.totalCashBalanceCents).toBe(3_500_000_00n)
    expect(result.totalReceivablesCents).toBe(1_350_000_00n)
    expect(result.activeStudentReceivablesCents).toBe(1_350_000_00n)
    expect(result.alumniReceivablesCents).toBe(0n)
    expect(result.alumniReceivableCount).toBe(0)
    expect(result.dailyReceipts.totalCents).toBe(1_550_000_00n)
    expect(result.monthlySeries).toHaveLength(12)
    expect(
      result.activityRecapsByClass.map((row) => row.classLabel).sort(),
    ).toEqual(['Lainnya', 'Pendaftar PSB'])
  })
})
