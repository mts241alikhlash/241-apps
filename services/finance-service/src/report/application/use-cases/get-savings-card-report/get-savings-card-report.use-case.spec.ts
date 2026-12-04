import { NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { ISavingsReadPort } from '../../../../savings/domain/repositories/savings-read.port.js'
import type { ISavingsRepository } from '../../../../savings/domain/repositories/savings.repository.js'
import type { PayerDirectoryService } from '../../services/payer-directory.service.js'
import { GetSavingsCardReportUseCase } from './get-savings-card-report.use-case.js'

const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'

describe('GetSavingsCardReportUseCase', () => {
  it('throws NotFoundException when neither student nor savings account exists', async () => {
    const savings = {
      findAccountByUserId: vi.fn().mockResolvedValue(null),
    } as unknown as ISavingsRepository
    const savingsReads = {
      findAllTransactionsByAccountId: vi.fn(),
    } as unknown as ISavingsReadPort
    const directory = {
      findOptionalStudentByUserId: vi.fn().mockResolvedValue(null),
    } as unknown as PayerDirectoryService

    const useCase = new GetSavingsCardReportUseCase(
      savings,
      savingsReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    await expect(useCase.execute({ userId: USER_1 })).rejects.toThrow(
      NotFoundException,
    )
  })

  it('returns empty transactions cleanly when student exists with no savings account yet', async () => {
    const savings = {
      findAccountByUserId: vi.fn().mockResolvedValue(null),
    } as unknown as ISavingsRepository
    const savingsReads = {
      findAllTransactionsByAccountId: vi.fn(),
    } as unknown as ISavingsReadPort
    const directory = {
      findOptionalStudentByUserId: vi.fn().mockResolvedValue({
        id: 'stu-1',
        userId: USER_1,
        nis: '241001',
        nisn: '001',
        status: 'ACTIVE',
        gradeId: 'g-1',
        gradeName: 'Kelas 7',
        fullName: 'Santri Pertama',
      }),
    } as unknown as PayerDirectoryService

    const useCase = new GetSavingsCardReportUseCase(
      savings,
      savingsReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const result = await useCase.execute({ userId: USER_1 })
    expect(result.accountId).toBeNull()
    expect(result.studentName).toBe('Santri Pertama')
    expect(result.currentBalanceCents).toBe(0n)
    expect(result.transactions).toEqual([])
  })
})
