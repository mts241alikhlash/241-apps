import { NotFoundException } from '@nestjs/common'
import type { ISchoolProfilePort } from '../../../../platform/school-profile/school-profile.port.js'
import type { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import type { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { GetCashierDepositUseCase } from './get-cashier-deposit.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

const DEPOSIT: CashierDepositRecord = {
  id: 'dep-1',
  depositNumber: 'STR-202612-0001',
  depositDate: NOW,
  submittedBy: 'tu-1',
  submittedAt: NOW,
  receivedBy: null,
  receivedAt: null,
  totalAmountCents: 300_000_00n,
  status: 'SUBMITTED',
  note: 'Setoran harian',
  rejectionReason: null,
  createdAt: NOW,
  updatedAt: NOW,
  items: [],
}

describe('GetCashierDepositUseCase', () => {
  it('returns deposit with school letterhead fallback', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(DEPOSIT),
    } as unknown as ICashierDepositRepository
    const schoolProfile: ISchoolProfilePort = {
      getProfile: vi.fn().mockResolvedValue(null),
    }
    const studentLookup = {
      searchStudents: vi.fn().mockResolvedValue([]),
    } as unknown as IStudentLookupPort

    const useCase = new GetCashierDepositUseCase(
      repo,
      schoolProfile,
      studentLookup,
    )
    const res = await useCase.execute('dep-1')

    expect(res.deposit).toEqual(DEPOSIT)
    expect(res.school.name).toBe('MTs Persis 241 Al-Ikhlash')
  })

  it('throws 404 when deposit is missing', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as ICashierDepositRepository
    const schoolProfile: ISchoolProfilePort = {
      getProfile: vi.fn(),
    }
    const studentLookup = {
      searchStudents: vi.fn(),
    } as unknown as IStudentLookupPort

    const useCase = new GetCashierDepositUseCase(
      repo,
      schoolProfile,
      studentLookup,
    )
    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundException)
  })
})
