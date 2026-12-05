import type { FeePackageRecord } from '../../../domain/entities/fee-config.entity.js'
import type { IFeeConfigRepository } from '../../../domain/repositories/fee-config.repository.js'
import { ListFeePackagesUseCase } from './list-fee-packages.use-case.js'

const SAMPLE: FeePackageRecord = {
  id: 'pkg-1',
  code: 'PAKET_PPDB_DAFTAR_ULANG',
  name: 'Paket Daftar Ulang PPDB',
  description: null,
  maxInstallmentSemesters: 4,
  isActive: true,
  deletedAt: null,
  createdAt: new Date('2026-12-04T00:00:00.000Z'),
  updatedAt: new Date('2026-12-04T00:00:00.000Z'),
  items: [],
}

describe('ListFeePackagesUseCase', () => {
  it('delegates filters to IFeeConfigRepository.listFeePackages', async () => {
    const listFeePackages = vi.fn().mockResolvedValue([SAMPLE])
    const useCase = new ListFeePackagesUseCase({
      listFeePackages,
    } as unknown as IFeeConfigRepository)

    const result = await useCase.execute({ isActive: true, search: 'PPDB' })

    expect(result).toEqual([SAMPLE])
    expect(listFeePackages).toHaveBeenCalledWith({
      isActive: true,
      search: 'PPDB',
    })
  })
})
