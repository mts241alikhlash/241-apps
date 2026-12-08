import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { UnremittedCashReceiptRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import type { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { ListUnremittedPaymentsUseCase } from './list-unremitted-payments.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('ListUnremittedPaymentsUseCase', () => {
  it('forwards sourceType and filters to repository and enriches SAVINGS_DEPOSIT counterparties fail-soft', async () => {
    const items: UnremittedCashReceiptRecord[] = [
      {
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0001',
        transactionDate: NOW,
        description: 'Setoran Tabungan Santri',
        counterpartyUserId: 'stu-user-1',
        counterpartyName: '',
        counterpartyCode: '',
        cashAccountId: 'cash-1',
        cashAccountName: 'Kas Tunai',
        amountCents: 50_000_00n,
        actorId: 'tu-1',
        note: null,
        createdAt: NOW,
      },
    ]
    const repo = {
      findUnremittedCashReceipts: vi.fn().mockResolvedValue(items),
    } as unknown as ICashierDepositRepository
    const studentLookup = {
      searchStudents: vi.fn().mockResolvedValue([
        {
          id: 's-1',
          userId: 'stu-user-1',
          nis: '241001',
          nisn: '001',
          status: 'ACTIVE',
          gradeId: 'g-1',
          gradeName: 'VII',
          fullName: 'Ahmad Fauzan',
        },
      ]),
    } as unknown as IStudentLookupPort

    const useCase = new ListUnremittedPaymentsUseCase(repo, studentLookup)
    const res = await useCase.execute({
      sourceType: 'SAVINGS_DEPOSIT',
      search: 'TAB-202612',
    })

    expect(repo.findUnremittedCashReceipts).toHaveBeenCalledWith({
      sourceType: 'SAVINGS_DEPOSIT',
      receivedBy: undefined,
      cashAccountId: undefined,
      fromDate: undefined,
      toDate: undefined,
      search: 'TAB-202612',
      savingsSearchUserIds: ['stu-user-1'],
    })
    expect(res[0]?.counterpartyName).toBe('Ahmad Fauzan')
    expect(res[0]?.counterpartyCode).toBe('241001')
  })

  it('falls back safely when student lookup fails', async () => {
    const items: UnremittedCashReceiptRecord[] = [
      {
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0001',
        transactionDate: NOW,
        description: 'Setoran Tabungan Santri',
        counterpartyUserId: 'stu-user-1',
        counterpartyName: '',
        counterpartyCode: '',
        cashAccountId: 'cash-1',
        cashAccountName: 'Kas Tunai',
        amountCents: 50_000_00n,
        actorId: 'tu-1',
        note: null,
        createdAt: NOW,
      },
    ]
    const repo = {
      findUnremittedCashReceipts: vi.fn().mockResolvedValue(items),
    } as unknown as ICashierDepositRepository
    const studentLookup = {
      searchStudents: vi
        .fn()
        .mockRejectedValue(new Error('student-service down')),
    } as unknown as IStudentLookupPort

    const useCase = new ListUnremittedPaymentsUseCase(repo, studentLookup)
    const res = await useCase.execute({})

    expect(res).toHaveLength(1)
    expect(res[0]?.counterpartyName).toBe('Santri')
  })
})
