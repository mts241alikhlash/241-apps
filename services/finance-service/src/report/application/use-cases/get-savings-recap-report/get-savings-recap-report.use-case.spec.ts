import { ConfigService } from '@nestjs/config'
import type { ISavingsReadPort } from '../../../../savings/domain/repositories/savings-read.port.js'
import type { PayerDirectoryService } from '../../services/payer-directory.service.js'
import { GetSavingsRecapReportUseCase } from './get-savings-recap-report.use-case.js'

const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'
const NOW = new Date('2026-12-04T00:00:00.000Z')

describe('GetSavingsRecapReportUseCase', () => {
  it('batch-resolves students and computes totalDeposits, totalWithdrawals, and totalSavingsLiability', async () => {
    const savingsReads = {
      findAllAccountsWithTotals: vi.fn().mockResolvedValue([
        {
          id: 'sav-1',
          userId: USER_1,
          currentBalanceCents: 150_000_00n,
          isActive: true,
          createdAt: NOW,
          updatedAt: NOW,
          totalDepositsCents: 200_000_00n,
          totalWithdrawalsCents: 50_000_00n,
        },
      ]),
    } as unknown as ISavingsReadPort

    const resolveStudents = vi.fn().mockResolvedValue(
      new Map([
        [
          USER_1,
          {
            id: 'stu-1',
            userId: USER_1,
            nis: '241001',
            nisn: '001',
            status: 'ACTIVE',
            gradeId: 'g-1',
            gradeName: 'Kelas 7',
            fullName: 'Santri Pertama',
          },
        ],
      ]),
    )

    const directory = {
      resolveStudentsByUserIds: resolveStudents,
    } as unknown as PayerDirectoryService

    const useCase = new GetSavingsRecapReportUseCase(
      savingsReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const result = await useCase.execute({})
    expect(resolveStudents).toHaveBeenCalledTimes(1)
    expect(result.items[0]?.studentName).toBe('Santri Pertama')
    expect(result.items[0]?.nis).toBe('241001')
    expect(result.totals.totalDepositsCents).toBe(200_000_00n)
    expect(result.totals.totalWithdrawalsCents).toBe(50_000_00n)
    expect(result.totals.totalSavingsLiabilityCents).toBe(150_000_00n)
  })

  it('reuses searchStudentsByQuery result without calling resolveStudentsByUserIds and forwards asOfDate', async () => {
    const asOfDate = new Date('2026-12-02T00:00:00.000Z')
    const findAllAccountsWithTotals = vi.fn().mockResolvedValue([
      {
        id: 'sav-1',
        userId: USER_1,
        currentBalanceCents: 100_000_00n,
        isActive: true,
        createdAt: NOW,
        updatedAt: NOW,
        totalDepositsCents: 100_000_00n,
        totalWithdrawalsCents: 0n,
      },
    ])
    const savingsReads = {
      findAllAccountsWithTotals,
    } as unknown as ISavingsReadPort

    const studentMap = new Map([
      [
        USER_1,
        {
          id: 'stu-1',
          userId: USER_1,
          nis: '241001',
          nisn: '001',
          status: 'ACTIVE' as const,
          gradeId: 'g-1',
          gradeName: 'Kelas 7',
          fullName: 'Santri Pertama',
        },
      ],
    ])
    const searchStudentsByQuery = vi.fn().mockResolvedValue({
      userIds: [USER_1],
      byUserId: studentMap,
    })
    const resolveStudentsByUserIds = vi.fn()
    const directory = {
      searchStudentsByQuery,
      resolveStudentsByUserIds,
    } as unknown as PayerDirectoryService

    const useCase = new GetSavingsRecapReportUseCase(
      savingsReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const result = await useCase.execute({ search: 'Santri', asOfDate })

    expect(searchStudentsByQuery).toHaveBeenCalledTimes(1)
    expect(searchStudentsByQuery).toHaveBeenCalledWith('Santri')
    expect(resolveStudentsByUserIds).not.toHaveBeenCalled()
    expect(findAllAccountsWithTotals).toHaveBeenCalledWith({
      userIds: [USER_1],
      isActive: undefined,
      asOfDate,
    })
    expect(result.items[0]?.currentBalanceCents).toBe(100_000_00n)
  })
})
