import { NotFoundException } from '@nestjs/common'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type { ICashAccountRepository } from '../../../../cash-account/domain/repositories/cash-account.repository.js'
import type { IFundRepository } from '../../../../fund/domain/repositories/fund.repository.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type {
  StudentSavingsAccountRecord,
  StudentSavingsTransactionRecord,
} from '../../../domain/entities/savings.entity.js'
import type { ISavingsRepository } from '../../../domain/repositories/savings.repository.js'
import { SavingsReferenceService } from '../../services/savings-reference.service.js'
import { ListStudentSavingsTransactionsUseCase } from './list-student-savings-transactions.use-case.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')
const USER_ID = '22222222-2222-4222-8222-222222222201'
const STUDENT_ID = '33333333-3333-4333-8333-333333333301'

const ACCOUNT: StudentSavingsAccountRecord = {
  id: 'sav-1',
  userId: USER_ID,
  currentBalanceCents: 100_000_00n,
  isActive: true,
  createdAt: NOW,
  updatedAt: NOW,
}

const TX_ROW: StudentSavingsTransactionRecord = {
  id: 'tx-1',
  slipNumber: 'TAB-202612-0001',
  savingsAccountId: 'sav-1',
  transactionDate: NOW,
  type: 'DEPOSIT',
  cashAccountId: 'cash-1',
  amountCents: 100_000_00n,
  balanceAfterCents: 100_000_00n,
  note: null,
  status: 'POSTED',
  voidReason: null,
  processedBy: 'actor-1',
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
}

describe('ListStudentSavingsTransactionsUseCase', () => {
  it('returns paginated transactions with resolved student & account metadata', async () => {
    const savings: ISavingsRepository = {
      findPaginatedAccounts: vi.fn(),
      sumTotalLiability: vi.fn(),
      findAccountByUserId: vi.fn().mockResolvedValue(ACCOUNT),
      findOrCreateAccountForUpdate: vi.fn(),
      findAccountByUserIdForUpdate: vi.fn(),
      findAccountByTransactionIdForUpdate: vi.fn(),
      findTransactionById: vi.fn(),
      findPaginatedTransactions: vi.fn().mockResolvedValue({
        data: [TX_ROW],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      }),
      recordTransactionAndRecalculate: vi.fn(),
      markVoidedAndRecalculate: vi.fn(),
      findActiveDepositForSavingsTransaction: vi.fn().mockResolvedValue(null),
    }

    const studentLookup: IStudentLookupPort = {
      searchStudents: vi.fn(),
      findStudentIdByUserId: vi.fn().mockResolvedValue(STUDENT_ID),
      listByIds: vi
        .fn()
        .mockResolvedValue([
          { id: STUDENT_ID, userId: USER_ID, nis: '241001', fullName: 'Ahmad' },
        ]),
      searchEnrollments: vi.fn(),
    }

    const refs = new SavingsReferenceService(
      studentLookup,
      {} as ICashAccountRepository,
      {} as IFundRepository,
      {} as IAccountRepository,
    )
    const useCase = new ListStudentSavingsTransactionsUseCase(savings, refs)

    const result = await useCase.execute({ userId: USER_ID })

    expect(result.data).toEqual([TX_ROW])
    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      accountId: 'sav-1',
      userId: USER_ID,
      studentId: STUDENT_ID,
      studentNis: '241001',
      studentName: 'Ahmad',
      currentBalanceCents: 100_000_00n,
      isActive: true,
    })
  })

  it('returns empty list for an existing student with no savings account yet, and throws 404 when neither student nor account exists', async () => {
    const savingsNoAcc: ISavingsRepository = {
      findPaginatedAccounts: vi.fn(),
      sumTotalLiability: vi.fn(),
      findAccountByUserId: vi.fn().mockResolvedValue(null),
      findOrCreateAccountForUpdate: vi.fn(),
      findAccountByUserIdForUpdate: vi.fn(),
      findAccountByTransactionIdForUpdate: vi.fn(),
      findTransactionById: vi.fn(),
      findPaginatedTransactions: vi.fn(),
      recordTransactionAndRecalculate: vi.fn(),
      markVoidedAndRecalculate: vi.fn(),
      findActiveDepositForSavingsTransaction: vi.fn().mockResolvedValue(null),
    }

    const studentLookupFound: IStudentLookupPort = {
      searchStudents: vi.fn(),
      findStudentIdByUserId: vi.fn().mockResolvedValue(STUDENT_ID),
      listByIds: vi
        .fn()
        .mockResolvedValue([
          { id: STUDENT_ID, userId: USER_ID, nis: '241001', fullName: 'Ahmad' },
        ]),
      searchEnrollments: vi.fn(),
    }

    const refsFound = new SavingsReferenceService(
      studentLookupFound,
      {} as ICashAccountRepository,
      {} as IFundRepository,
      {} as IAccountRepository,
    )
    const useCaseFound = new ListStudentSavingsTransactionsUseCase(
      savingsNoAcc,
      refsFound,
    )
    const empty = await useCaseFound.execute({ userId: USER_ID })
    expect(empty.data).toEqual([])
    expect(empty.meta.currentBalanceCents).toBe(0n)
    expect(empty.meta.accountId).toBeNull()

    const studentLookupMissing: IStudentLookupPort = {
      searchStudents: vi.fn(),
      findStudentIdByUserId: vi.fn().mockResolvedValue(null),
      listByIds: vi.fn(),
      searchEnrollments: vi.fn(),
    }
    const refsMissing = new SavingsReferenceService(
      studentLookupMissing,
      {} as ICashAccountRepository,
      {} as IFundRepository,
      {} as IAccountRepository,
    )
    const useCaseMissing = new ListStudentSavingsTransactionsUseCase(
      savingsNoAcc,
      refsMissing,
    )
    await expect(useCaseMissing.execute({ userId: USER_ID })).rejects.toThrow(
      NotFoundException,
    )
  })
})
