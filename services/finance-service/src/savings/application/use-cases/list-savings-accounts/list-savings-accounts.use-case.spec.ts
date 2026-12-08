import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { StudentSavingsAccountRecord } from '../../../domain/entities/savings.entity.js'
import type { ISavingsRepository } from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'
import { ListSavingsAccountsUseCase } from './list-savings-accounts.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')
const USER_1 = '22222222-2222-4222-8222-222222222201'
const USER_2 = '22222222-2222-4222-8222-222222222202'
const STUDENT_1 = '33333333-3333-4333-8333-333333333301'
const STUDENT_2 = '33333333-3333-4333-8333-333333333302'

const ACCOUNT_1: StudentSavingsAccountRecord = {
  id: 'sav-1',
  userId: USER_1,
  currentBalanceCents: 130_000_00n,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
}

const ACCOUNT_2: StudentSavingsAccountRecord = {
  id: 'sav-2',
  userId: USER_2,
  currentBalanceCents: 200_000_00n,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
}

describe('ListSavingsAccountsUseCase', () => {
  it('batch-resolves student names and NIS without N+1 calls and returns totalSavingsLiabilityCents', async () => {
    const savings: ISavingsRepository = {
      findPaginatedAccounts: vi.fn().mockResolvedValue({
        data: [ACCOUNT_1, ACCOUNT_2],
        meta: {
          page: 1,
          limit: 10,
          total: 2,
          totalPages: 1,
          totalSavingsLiabilityCents: 330_000_00n,
        },
      }),
      sumTotalLiability: vi.fn().mockResolvedValue(330_000_00n),
      findAccountByUserId: vi.fn(),
      findOrCreateAccountForUpdate: vi.fn(),
      findAccountByUserIdForUpdate: vi.fn(),
      findAccountByTransactionIdForUpdate: vi.fn(),
      findTransactionById: vi.fn(),
      findPaginatedTransactions: vi.fn(),
      recordTransactionAndRecalculate: vi.fn(),
      markVoidedAndRecalculate: vi.fn(),
      findActiveDepositForSavingsTransaction: vi.fn().mockResolvedValue(null),
    }

    const studentLookup: IStudentLookupPort = {
      searchStudents: vi.fn().mockResolvedValue([
        {
          id: STUDENT_1,
          userId: USER_1,
          nis: '241001',
          nisn: '001',
          status: 'ACTIVE',
          gradeId: null,
          gradeName: null,
          fullName: 'Ahmad',
        },
        {
          id: STUDENT_2,
          userId: USER_2,
          nis: '241002',
          nisn: '002',
          status: 'ACTIVE',
          gradeId: null,
          gradeName: null,
          fullName: 'Budi',
        },
      ]),
      findStudentIdByUserId: vi.fn(),
      listByIds: vi.fn(),
      searchEnrollments: vi.fn(),
    }

    const refs = new SavingsReferenceService(
      studentLookup,
      {} as ICashAccountRepository,
      {} as IFundRepository,
      {} as IAccountRepository,
    )
    const useCase = new ListSavingsAccountsUseCase(savings, refs)

    const result = await useCase.execute({ page: 1, limit: 10 })

    expect(studentLookup.searchStudents).toHaveBeenCalledTimes(1)
    expect(studentLookup.findStudentIdByUserId).not.toHaveBeenCalled()
    expect(result.data).toEqual([
      {
        ...ACCOUNT_1,
        studentId: STUDENT_1,
        studentNis: '241001',
        studentName: 'Ahmad',
      },
      {
        ...ACCOUNT_2,
        studentId: STUDENT_2,
        studentNis: '241002',
        studentName: 'Budi',
      },
    ])
    expect(result.meta.totalSavingsLiabilityCents).toBe(330_000_00n)
  })

  it('returns empty page immediately when search matches no students while preserving totalSavingsLiabilityCents', async () => {
    const savings: ISavingsRepository = {
      findPaginatedAccounts: vi.fn(),
      sumTotalLiability: vi.fn().mockResolvedValue(330_000_00n),
      findAccountByUserId: vi.fn(),
      findOrCreateAccountForUpdate: vi.fn(),
      findAccountByUserIdForUpdate: vi.fn(),
      findAccountByTransactionIdForUpdate: vi.fn(),
      findTransactionById: vi.fn(),
      findPaginatedTransactions: vi.fn(),
      recordTransactionAndRecalculate: vi.fn(),
      markVoidedAndRecalculate: vi.fn(),
      findActiveDepositForSavingsTransaction: vi.fn().mockResolvedValue(null),
    }

    const studentLookup: IStudentLookupPort = {
      searchStudents: vi.fn().mockResolvedValue([]),
      findStudentIdByUserId: vi.fn(),
      listByIds: vi.fn(),
      searchEnrollments: vi.fn(),
    }

    const refs = new SavingsReferenceService(
      studentLookup,
      {} as ICashAccountRepository,
      {} as IFundRepository,
      {} as IAccountRepository,
    )
    const useCase = new ListSavingsAccountsUseCase(savings, refs)

    const result = await useCase.execute({
      search: 'Unknown',
      page: 1,
      limit: 10,
    })

    expect(savings.findPaginatedAccounts).not.toHaveBeenCalled()
    expect(result.data).toEqual([])
    expect(result.meta.total).toBe(0)
    expect(result.meta.totalSavingsLiabilityCents).toBe(330_000_00n)
  })

  it('falls back to batched listByIds for userIds absent from searchStudents', async () => {
    const savings: ISavingsRepository = {
      findPaginatedAccounts: vi.fn().mockResolvedValue({
        data: [ACCOUNT_1],
        meta: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
          totalSavingsLiabilityCents: 130_000_00n,
        },
      }),
      sumTotalLiability: vi.fn(),
      findAccountByUserId: vi.fn(),
      findOrCreateAccountForUpdate: vi.fn(),
      findAccountByUserIdForUpdate: vi.fn(),
      findAccountByTransactionIdForUpdate: vi.fn(),
      findTransactionById: vi.fn(),
      findPaginatedTransactions: vi.fn(),
      recordTransactionAndRecalculate: vi.fn(),
      markVoidedAndRecalculate: vi.fn(),
      findActiveDepositForSavingsTransaction: vi.fn().mockResolvedValue(null),
    }

    const studentLookup: IStudentLookupPort = {
      searchStudents: vi.fn().mockResolvedValue([]),
      findStudentIdByUserId: vi.fn().mockResolvedValue(STUDENT_1),
      listByIds: vi
        .fn()
        .mockResolvedValue([
          { id: STUDENT_1, userId: USER_1, nis: '241001', fullName: 'Ahmad' },
        ]),
      searchEnrollments: vi.fn(),
    }

    const refs = new SavingsReferenceService(
      studentLookup,
      {} as ICashAccountRepository,
      {} as IFundRepository,
      {} as IAccountRepository,
    )
    const useCase = new ListSavingsAccountsUseCase(savings, refs)

    const result = await useCase.execute({})

    expect(studentLookup.listByIds).toHaveBeenCalledWith([STUDENT_1])
    expect(result.data[0]?.studentName).toBe('Ahmad')
    expect(result.data[0]?.studentNis).toBe('241001')
  })
})
