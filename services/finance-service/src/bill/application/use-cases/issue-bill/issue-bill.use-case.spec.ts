import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type {
  FeePackageRecord,
  FeeTypeRecord,
  StudentFeeConcessionRecord,
} from '../../../../fee-config/domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../../fee-config/domain/repositories/fee-config.repository.js'
import type { Fund } from '../../../../fund/domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { IAdmissionLookupPort } from '../../../../platform/admission-lookup/admission-lookup.port.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type {
  CreateBillRepoInput,
  IBillRepository,
} from '../../../domain/repositories/bill.repository.js'
import { BillIssuanceService } from '../../services/bill-issuance.service.js'
import { IssueBillUseCase } from './issue-bill.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const STUDENT_USER_ID = '22222222-2222-4222-8222-222222222222'
const APPLICANT_USER_ID = '33333333-3333-4333-8333-333333333333'
const AY_ID = '44444444-4444-4444-8444-444444444444'
const ISSUE_DATE = new Date('2026-12-04T00:00:00.000Z')
const NOW = new Date('2026-12-04T01:00:00.000Z')

const SPP_FEE_TYPE: FeeTypeRecord = {
  id: 'ft-spp',
  code: 'SPP_BULANAN',
  name: 'SPP Bulanan',
  fundId: 'fund-spp',
  categoryId: 'cat-spp',
  receivableCoaId: 'coa-1201',
  revenueCoaId: 'coa-4101',
  billingCycle: 'MONTHLY',
  defaultAmountCents: 150_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const PPDB_GEDUNG: FeeTypeRecord = {
  id: 'ft-gedung',
  code: 'PPDB_GEDUNG',
  name: 'Biaya Gedung PPDB',
  fundId: 'fund-ppdb',
  categoryId: 'cat-gedung',
  receivableCoaId: 'coa-1202',
  revenueCoaId: 'coa-4102',
  billingCycle: 'ONE_TIME',
  defaultAmountCents: 900_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const PPDB_SERAGAM: FeeTypeRecord = {
  id: 'ft-seragam',
  code: 'PPDB_SERAGAM',
  name: 'Biaya Seragam PPDB',
  fundId: 'fund-ppdb',
  categoryId: 'cat-seragam',
  receivableCoaId: 'coa-1202',
  revenueCoaId: 'coa-4102',
  billingCycle: 'ONE_TIME',
  defaultAmountCents: 400_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const PPDB_BUKU: FeeTypeRecord = {
  id: 'ft-buku',
  code: 'PPDB_BUKU',
  name: 'Biaya Buku PPDB',
  fundId: 'fund-ppdb',
  categoryId: 'cat-buku',
  receivableCoaId: 'coa-1202',
  revenueCoaId: 'coa-4102',
  billingCycle: 'ONE_TIME',
  defaultAmountCents: 200_000_00n,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
}

const PPDB_PACKAGE: FeePackageRecord = {
  id: 'pkg-ppdb',
  code: 'PAKET_PPDB_DAFTAR_ULANG',
  name: 'Paket Daftar Ulang PPDB',
  description: null,
  maxInstallmentSemesters: 4,
  isActive: true,
  deletedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
  items: [
    {
      id: 'pi-1',
      feePackageId: 'pkg-ppdb',
      feeTypeId: 'ft-gedung',
      amountCents: 900_000_00n,
      sortOrder: 1,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'pi-2',
      feePackageId: 'pkg-ppdb',
      feeTypeId: 'ft-seragam',
      amountCents: 400_000_00n,
      sortOrder: 2,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'pi-3',
      feePackageId: 'pkg-ppdb',
      feeTypeId: 'ft-buku',
      amountCents: 200_000_00n,
      sortOrder: 3,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
}

const FUNDS: Fund[] = [
  {
    id: 'fund-spp',
    code: 'SPP',
    name: 'SPP',
    restriction: 'UNRESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 1,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'fund-ppdb',
    code: 'PPDB',
    name: 'PPDB',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 2,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
]

const ACCOUNTS_BY_CODE: Record<string, Account> = {
  '3101': {
    id: 'coa-3101',
    code: '3101',
    name: 'Aset Neto Tanpa Pembatasan',
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    restriction: 'UNRESTRICTED',
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  '3201': {
    id: 'coa-3201',
    code: '3201',
    name: 'Aset Neto Dengan Pembatasan',
    type: 'NET_ASSET',
    normalBalance: 'CREDIT',
    restriction: 'RESTRICTED',
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
  '4901': {
    id: 'coa-4901',
    code: '4901',
    name: 'Potongan & Keringanan',
    type: 'REVENUE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
}

function createHarness(options?: {
  concessions?: StudentFeeConcessionRecord[]
  studentId?: string | null
  applicantFound?: boolean
  createBillError?: Error
}) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedJournals: PostJournalInput[] = []
  let journalSeq = 0

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput) => {
      postedJournals.push(input)
      journalSeq += 1
      return Promise.resolve({
        id: `journal-${journalSeq}`,
        entryNumber: input.entryNumber ?? `JU-202612-000${journalSeq}`,
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: input.sourceRef ?? null,
        status: 'POSTED' as const,
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn().mockResolvedValue('INV-202612-0001'),
  }

  const allFeeTypes = [SPP_FEE_TYPE, PPDB_GEDUNG, PPDB_SERAGAM, PPDB_BUKU]
  const feeConfigs: IFeeConfigRepository = {
    listFeeTypes: vi.fn(),
    findFeeTypeById: vi.fn((id: string) =>
      Promise.resolve(allFeeTypes.find((ft) => ft.id === id) ?? null),
    ),
    findFeeTypesByIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(allFeeTypes.filter((ft) => ids.includes(ft.id))),
    ),
    findFeeTypeByCode: vi.fn(),
    createFeeType: vi.fn(),
    updateFeeType: vi.fn(),
    listFeePackages: vi.fn(),
    findFeePackageById: vi.fn((id: string) =>
      Promise.resolve(id === PPDB_PACKAGE.id ? PPDB_PACKAGE : null),
    ),
    findFeePackageByCode: vi.fn(),
    createFeePackage: vi.fn(),
    updateFeePackage: vi.fn(),
    listConcessions: vi.fn().mockResolvedValue(options?.concessions ?? []),
    findConcessionById: vi.fn(),
    createConcession: vi.fn(),
    updateConcession: vi.fn(),
  }

  const accounts: IAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByCode: vi.fn((code: string) =>
      Promise.resolve(ACCOUNTS_BY_CODE[code] ?? null),
    ),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    allocateCashPostingAccount: vi.fn(),
    wouldCreateCycle: vi.fn(),
    getUsage: vi.fn(),
  }

  const funds: IFundRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(FUNDS.filter((f) => ids.includes(f.id))),
    ),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    getUsage: vi.fn(),
  }

  const studentLookup: IStudentLookupPort = {
    searchStudents: vi.fn(),
    findStudentIdByUserId: vi
      .fn()
      .mockResolvedValue(
        options?.studentId !== undefined ? options.studentId : 'student-1',
      ),
    listByIds: vi.fn().mockResolvedValue([
      {
        id: 'student-1',
        userId: STUDENT_USER_ID,
        nis: '2026001',
        fullName: 'Santri Ahmad',
      },
    ]),
    searchEnrollments: vi.fn(),
  }

  const admissionLookup: IAdmissionLookupPort = {
    listApplications: vi.fn(),
    findByUserIds: vi.fn().mockResolvedValue(
      options?.applicantFound === false
        ? []
        : [
            {
              id: 'app-1',
              userId: APPLICANT_USER_ID,
              registrationNumber: 'PPDB-2026-001',
              fullName: 'Calon Santri Budi',
              status: 'ACCEPTED',
              waveId: 'wave-1',
              waveName: 'Gelombang 1',
              targetGradeId: 'grade-7',
            },
          ],
    ),
  }

  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByIdForUpdate: vi.fn(),
    findByIdsForUpdate: vi.fn(),
    acquireMonthlyLock: vi.fn().mockResolvedValue(undefined),
    findMonthlyBilledPayerUserIds: vi.fn().mockResolvedValue(new Set<string>()),
    createBill: options?.createBillError
      ? vi.fn().mockRejectedValue(options.createBillError)
      : vi.fn((input: CreateBillRepoInput): Promise<StudentBillRecord> =>
          Promise.resolve({
            id: input.id,
            billNumber: input.billNumber,
            payerUserId: input.payerUserId,
            payerKind: input.payerKind,
            payerNameSnapshot: input.payerNameSnapshot,
            payerCodeSnapshot: input.payerCodeSnapshot,
            admissionApplicationId: input.admissionApplicationId,
            studentId: input.studentId,
            academicYearId: input.academicYearId,
            semesterId: input.semesterId,
            periodYear: input.periodYear,
            periodMonth: input.periodMonth,
            issueDate: input.issueDate,
            dueDate: input.dueDate,
            isOpeningBalance: input.isOpeningBalance,
            feePackageId: input.feePackageId,
            totalAmountCents: input.totalAmountCents,
            waivedAmountCents: input.waivedAmountCents,
            writtenOffAmountCents: 0n,
            paidAmountCents: 0n,
            status: input.status,
            maxInstallmentSemesters: input.maxInstallmentSemesters,
            note: input.note,
            voidReason: null,
            issueJournalEntryId: input.issueJournalEntryId,
            createdBy: input.createdBy,
            createdAt: NOW,
            updatedAt: NOW,
            items: input.items.map((item) => ({
              id: item.id,
              billId: input.id,
              payerUserId: item.payerUserId,
              feeTypeId: item.feeTypeId,
              fundId: item.fundId,
              categoryId: item.categoryId,
              receivableCoaId: item.receivableCoaId,
              revenueCoaId: item.revenueCoaId,
              description: item.description,
              periodYear: item.periodYear,
              periodMonth: item.periodMonth,
              amountCents: item.amountCents,
              waivedAmountCents: item.waivedAmountCents,
              writtenOffAmountCents: 0n,
              paidAmountCents: 0n,
              isVoided: false,
              createdAt: NOW,
              updatedAt: NOW,
            })),
            adjustments: input.adjustments.map((adj) => ({
              id: adj.id,
              billId: input.id,
              billItemId: adj.billItemId,
              kind: adj.kind,
              amountCents: adj.amountCents,
              reason: adj.reason,
              approvedBy: adj.approvedBy,
              journalEntryId: adj.journalEntryId,
              createdAt: NOW,
            })),
          }),
        ),
    applyAdjustment: vi.fn(),
    applyPaidAmounts: vi.fn(),
    markVoided: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const issuance = new BillIssuanceService(ledger, bills, accounts, funds)
  const useCase = new IssueBillUseCase(
    ledger,
    feeConfigs,
    studentLookup,
    admissionLookup,
    issuance,
    auditLog,
  )

  return {
    useCase,
    bills,
    ledger,
    feeConfigs,
    postedJournals,
    studentLookup,
    admissionLookup,
    auditLog,
  }
}

describe('IssueBillUseCase', () => {
  it('issues a PPDB package bill for an APPLICANT with 3 items and BILL_ISSUE journal (Dr 1202 / Cr 4102 per category)', async () => {
    const { useCase, postedJournals, auditLog } = createHarness()

    const bill = await useCase.execute({
      payerKind: 'APPLICANT',
      payerUserId: APPLICANT_USER_ID,
      feePackageId: PPDB_PACKAGE.id,
      academicYearId: AY_ID,
      issueDate: ISSUE_DATE,
      dueDate: null,
      actorId: ACTOR_ID,
    })

    expect(bill.billNumber).toBe('INV-202612-0001')
    expect(bill.payerKind).toBe('APPLICANT')
    expect(bill.payerNameSnapshot).toBe('Calon Santri Budi')
    expect(bill.payerCodeSnapshot).toBe('PPDB-2026-001')
    expect(bill.admissionApplicationId).toBe('app-1')
    expect(bill.studentId).toBeNull()
    expect(bill.maxInstallmentSemesters).toBe(4)
    expect(bill.dueDate).toBeNull()
    expect(bill.totalAmountCents).toBe(1_500_000_00n)
    expect(bill.items).toHaveLength(3)
    expect(postedJournals).toHaveLength(1)
    expect(postedJournals[0]?.sourceType).toBe('BILL_ISSUE')
    expect(postedJournals[0]?.entryNumber).toBe('INV-202612-0001')
    expect(postedJournals[0]?.lines).toHaveLength(6)
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-bills.create' }),
    )
  })

  it('issues opening balance bills crediting 3101/3201 instead of 410x revenue and skips auto-concessions', async () => {
    const { useCase, postedJournals } = createHarness({
      concessions: [
        {
          id: 'conc-1',
          userId: STUDENT_USER_ID,
          feeTypeId: SPP_FEE_TYPE.id,
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          effectiveTo: null,
          reason: 'Anak Guru',
          isActive: true,
          approvedBy: ACTOR_ID,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    })

    const bill = await useCase.execute({
      payerKind: 'STUDENT',
      payerUserId: STUDENT_USER_ID,
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      issueDate: ISSUE_DATE,
      isOpeningBalance: true,
      amountCents: 450_000_00n,
      actorId: ACTOR_ID,
    })

    expect(bill.isOpeningBalance).toBe(true)
    expect(bill.totalAmountCents).toBe(450_000_00n)
    expect(bill.waivedAmountCents).toBe(0n)
    expect(bill.status).toBe('OPEN')
    expect(postedJournals).toHaveLength(1)
    expect(postedJournals[0]?.sourceType).toBe('OPENING_BALANCE')
    expect(postedJournals[0]?.lines).toEqual([
      expect.objectContaining({
        accountId: 'coa-1201',
        fundId: 'fund-spp',
        debitCents: 450_000_00n,
        creditCents: 0n,
      }),
      expect.objectContaining({
        accountId: 'coa-3101',
        fundId: 'fund-spp',
        debitCents: 0n,
        creditCents: 450_000_00n,
      }),
    ])
  })

  it('auto-applies active concession on single non-opening bill and posts BILL_WAIVER', async () => {
    const { useCase, postedJournals } = createHarness({
      concessions: [
        {
          id: 'conc-1',
          userId: STUDENT_USER_ID,
          feeTypeId: SPP_FEE_TYPE.id,
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
          effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
          effectiveTo: null,
          reason: 'Beasiswa Penuh',
          isActive: true,
          approvedBy: 'treasurer-1',
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    })

    const bill = await useCase.execute({
      payerKind: 'STUDENT',
      payerUserId: STUDENT_USER_ID,
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })

    expect(bill.status).toBe('WAIVED')
    expect(bill.waivedAmountCents).toBe(150_000_00n)
    expect(bill.adjustments).toHaveLength(1)
    expect(bill.adjustments[0]?.approvedBy).toBe('treasurer-1')
    expect(postedJournals.map((j) => j.sourceType)).toEqual([
      'BILL_ISSUE',
      'BILL_WAIVER',
    ])
  })

  it('rejects invalid combinations, missing payers, and duplicate monthly periods cleanly', async () => {
    const { useCase } = createHarness()

    await expect(
      useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        academicYearId: AY_ID,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        feeTypeId: SPP_FEE_TYPE.id,
        feePackageId: PPDB_PACKAGE.id,
        academicYearId: AY_ID,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        feePackageId: PPDB_PACKAGE.id,
        academicYearId: AY_ID,
        issueDate: ISSUE_DATE,
        amountCents: 100_000_00n,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        feeTypeId: SPP_FEE_TYPE.id,
        academicYearId: AY_ID,
        periodYear: 2026,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    const missingStudent = createHarness({ studentId: null })
    await expect(
      missingStudent.useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        feeTypeId: SPP_FEE_TYPE.id,
        academicYearId: AY_ID,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    const missingApplicant = createHarness({ applicantFound: false })
    await expect(
      missingApplicant.useCase.execute({
        payerKind: 'APPLICANT',
        payerUserId: APPLICANT_USER_ID,
        feePackageId: PPDB_PACKAGE.id,
        academicYearId: AY_ID,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    const duplicate = createHarness({
      createBillError: new ConflictException('Duplicate monthly bill'),
    })
    await expect(
      duplicate.useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        feeTypeId: SPP_FEE_TYPE.id,
        academicYearId: AY_ID,
        periodYear: 2026,
        periodMonth: 12,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
  })

  it('still returns created bill when audit write fails after commit', async () => {
    const { useCase, auditLog } = createHarness()
    vi.mocked(auditLog.create).mockRejectedValueOnce(
      new ServiceUnavailableException('identity down'),
    )
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const bill = await useCase.execute({
        payerKind: 'STUDENT',
        payerUserId: STUDENT_USER_ID,
        feeTypeId: SPP_FEE_TYPE.id,
        academicYearId: AY_ID,
        issueDate: ISSUE_DATE,
        actorId: ACTOR_ID,
      })
      expect(bill.billNumber).toBe('INV-202612-0001')
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
