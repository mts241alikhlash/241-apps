import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type {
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
import type {
  IStudentLookupPort,
  StudentLookupRef,
} from '../../../../platform/student-lookup/student-lookup.port.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type {
  CreateBillRepoInput,
  IBillRepository,
} from '../../../domain/repositories/bill.repository.js'
import { BillIssuanceService } from '../../services/bill-issuance.service.js'
import { BulkSppUseCase } from './bulk-spp.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const AY_ID = '44444444-4444-4444-8444-444444444444'
const GRADE_ID = '55555555-5555-4555-8555-555555555555'
const CLASSROOM_ID = '66666666-6666-4666-8666-666666666666'
const SEMESTER_ID = '77777777-7777-4777-8777-777777777777'
const U1 = '22222222-2222-4222-8222-222222222201'
const U2 = '22222222-2222-4222-8222-222222222202'
const ISSUE_DATE = new Date('2026-12-01T00:00:00.000Z')
const NOW = new Date('2026-12-01T02:00:00.000Z')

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

const ONE_TIME_FEE_TYPE: FeeTypeRecord = {
  ...SPP_FEE_TYPE,
  id: 'ft-ppdb',
  code: 'PPDB_GEDUNG',
  billingCycle: 'ONE_TIME',
}

const ACTIVE_STUDENTS: StudentLookupRef[] = [
  {
    id: 'st-1',
    userId: U1,
    nis: '2026001',
    nisn: '0001',
    status: 'ACTIVE',
    gradeId: GRADE_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Satu',
  },
  {
    id: 'st-2',
    userId: U2,
    nis: '2026002',
    nisn: '0002',
    status: 'ACTIVE',
    gradeId: GRADE_ID,
    gradeName: 'Kelas 7',
    fullName: 'Santri Dua',
  },
]

function createHarness(options?: {
  alreadyBilledInBulkPrecheck?: string[]
  alreadyBilledInsideTx?: string[]
  concessions?: StudentFeeConcessionRecord[]
  throwConflictOnUserId?: string
}) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedJournals: PostJournalInput[] = []
  let invSeq = 0
  let jSeq = 0
  const preBilled = new Set(options?.alreadyBilledInBulkPrecheck ?? [])
  const txBilled = new Set(options?.alreadyBilledInsideTx ?? [])

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput) => {
      postedJournals.push(input)
      jSeq += 1
      return Promise.resolve({
        id: `journal-${jSeq}`,
        entryNumber: input.entryNumber ?? `JU-202612-${jSeq}`,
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
    nextDocumentNumber: vi.fn(() => {
      invSeq += 1
      return Promise.resolve(`INV-202612-000${invSeq}`)
    }),
  }

  const feeConfigs: IFeeConfigRepository = {
    listFeeTypes: vi.fn(),
    findFeeTypeById: vi.fn((id: string) => {
      if (id === SPP_FEE_TYPE.id) return Promise.resolve(SPP_FEE_TYPE)
      if (id === ONE_TIME_FEE_TYPE.id) return Promise.resolve(ONE_TIME_FEE_TYPE)
      return Promise.resolve(null)
    }),
    findFeeTypesByIds: vi.fn(),
    findFeeTypeByCode: vi.fn(),
    createFeeType: vi.fn(),
    updateFeeType: vi.fn(),
    listFeePackages: vi.fn(),
    findFeePackageById: vi.fn(),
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
    findByCode: vi.fn((code: string): Promise<Account | null> => {
      if (code === '4901') {
        return Promise.resolve({
          id: 'coa-4901',
          code: '4901',
          name: 'Potongan',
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
        })
      }
      return Promise.resolve(null)
    }),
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
    findByIds: vi.fn().mockResolvedValue([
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
      } satisfies Fund,
    ]),
    findByCode: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    getUsage: vi.fn(),
  }

  const studentLookup: IStudentLookupPort = {
    searchStudents: vi.fn().mockResolvedValue(ACTIVE_STUDENTS),
    findStudentIdByUserId: vi.fn((userId: string) =>
      Promise.resolve(
        ACTIVE_STUDENTS.find((s) => s.userId === userId)?.id ?? null,
      ),
    ),
    listByIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(
        ACTIVE_STUDENTS.filter((s) => ids.includes(s.id)).map((s) => ({
          id: s.id,
          userId: s.userId,
          nis: s.nis,
          fullName: s.fullName,
        })),
      ),
    ),
    searchEnrollments: vi.fn().mockResolvedValue([
      {
        id: 'enr-1',
        studentId: 'st-1',
        classroomId: CLASSROOM_ID,
        semesterId: SEMESTER_ID,
        status: 'ACTIVE',
        studentUserId: U1,
        studentNis: '2026001',
        studentNisn: '0001',
        studentName: 'Santri Satu',
      },
    ]),
  }

  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByIdForUpdate: vi.fn(),
    findByIdsForUpdate: vi.fn(),
    acquireMonthlyLock: vi.fn().mockResolvedValue(undefined),
    findMonthlyBilledPayerUserIds: vi.fn((input, maybeTx) => {
      if (maybeTx) {
        const subset = (input.payerUserIds ?? []).filter((id) =>
          txBilled.has(id),
        )
        return Promise.resolve(new Set<string>(subset))
      }
      return Promise.resolve(new Set<string>(preBilled))
    }),
    createBill: vi.fn(
      (input: CreateBillRepoInput): Promise<StudentBillRecord> => {
        if (options?.throwConflictOnUserId === input.payerUserId) {
          return Promise.reject(new ConflictException('Duplicate monthly bill'))
        }
        txBilled.add(input.payerUserId)
        preBilled.add(input.payerUserId)
        return Promise.resolve({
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
          items: [],
          adjustments: [],
        })
      },
    ),
    applyAdjustment: vi.fn(),
    applyPaidAmounts: vi.fn(),
    markVoided: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const issuance = new BillIssuanceService(ledger, bills, accounts, funds)
  const useCase = new BulkSppUseCase(
    ledger,
    feeConfigs,
    studentLookup,
    bills,
    issuance,
    auditLog,
    new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
  )

  return {
    useCase,
    bills,
    studentLookup,
    postedJournals,
    auditLog,
  }
}

describe('BulkSppUseCase', () => {
  it('creates bills for target grade, auto-applies 100% concession as WAIVED + BILL_WAIVER, and is idempotent on rerun', async () => {
    const { useCase, bills, postedJournals, auditLog } = createHarness({
      concessions: [
        {
          id: 'conc-u2',
          userId: U2,
          feeTypeId: SPP_FEE_TYPE.id,
          discountType: 'PERCENTAGE',
          discountValueCents: 100_00n,
          effectiveFrom: new Date('2026-12-01T00:00:00.000Z'),
          effectiveTo: null,
          reason: 'Yatim',
          isActive: true,
          approvedBy: 'treasurer-1',
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
    })

    const run1 = await useCase.execute({
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      gradeId: GRADE_ID,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })

    expect(run1.createdCount).toBe(2)
    expect(run1.skippedCount).toBe(0)
    expect(bills.acquireMonthlyLock).toHaveBeenCalledTimes(2)
    expect(run1.bills.find((b) => b.payerUserId === U1)?.status).toBe('OPEN')
    expect(run1.bills.find((b) => b.payerUserId === U2)?.status).toBe('WAIVED')
    expect(postedJournals.map((j) => j.sourceType)).toEqual([
      'BILL_ISSUE',
      'BILL_ISSUE',
      'BILL_WAIVER',
    ])
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-bills.bulk-spp' }),
    )

    const run2 = await useCase.execute({
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      gradeId: GRADE_ID,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })

    expect(run2).toEqual({
      createdCount: 0,
      skippedCount: 2,
      bills: [],
    })
  })

  it('targets classroom enrollments when classroomId + semesterId provided and explicit userIds', async () => {
    const classroomHarness = createHarness()
    const classroomResult = await classroomHarness.useCase.execute({
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      semesterId: SEMESTER_ID,
      classroomId: CLASSROOM_ID,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })

    expect(
      classroomHarness.studentLookup.searchEnrollments,
    ).toHaveBeenCalledWith({
      classroomId: CLASSROOM_ID,
      semesterId: SEMESTER_ID,
      limit: 2000,
    })
    expect(classroomResult.createdCount).toBe(1)

    const userIdsHarness = createHarness()
    const userIdsResult = await userIdsHarness.useCase.execute({
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      userIds: [U1],
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })

    expect(userIdsResult.createdCount).toBe(1)
    expect(userIdsResult.bills[0]?.payerUserId).toBe(U1)
  })

  it('safely skips students already billed under concurrency lock or P2002 conflict', async () => {
    const lockSkipped = createHarness({ alreadyBilledInsideTx: [U1] })
    const res1 = await lockSkipped.useCase.execute({
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })
    expect(res1.createdCount).toBe(1)
    expect(res1.skippedCount).toBe(1)

    const conflictSkipped = createHarness({ throwConflictOnUserId: U1 })
    const res2 = await conflictSkipped.useCase.execute({
      feeTypeId: SPP_FEE_TYPE.id,
      academicYearId: AY_ID,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: ISSUE_DATE,
      actorId: ACTOR_ID,
    })
    expect(res2.createdCount).toBe(1)
    expect(res2.skippedCount).toBe(1)
  })

  it('rejects missing/non-MONTHLY feeTypeId, empty userIds, and missing explicit student userId', async () => {
    const { useCase } = createHarness()

    await expect(
      useCase.execute({
        feeTypeId: 'missing',
        academicYearId: AY_ID,
        periodYear: 2026,
        periodMonth: 12,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      useCase.execute({
        feeTypeId: ONE_TIME_FEE_TYPE.id,
        academicYearId: AY_ID,
        periodYear: 2026,
        periodMonth: 12,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        feeTypeId: SPP_FEE_TYPE.id,
        academicYearId: AY_ID,
        userIds: [],
        periodYear: 2026,
        periodMonth: 12,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      useCase.execute({
        feeTypeId: SPP_FEE_TYPE.id,
        academicYearId: AY_ID,
        userIds: ['99999999-9999-4999-8999-999999999999'],
        periodYear: 2026,
        periodMonth: 12,
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)
  })
})
