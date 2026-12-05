import { Test } from '@nestjs/testing'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { IAcademicYearRepository } from '../../domain/repositories/academic-year.repository.js'
import { AcademicYearInternalController } from './academic-year-internal.controller.js'

describe('AcademicYearInternalController', () => {
  const findAll = vi.fn()
  let controller: AcademicYearInternalController

  beforeEach(async () => {
    findAll.mockReset()
    const module = await Test.createTestingModule({
      controllers: [AcademicYearInternalController],
      providers: [{ provide: IAcademicYearRepository, useValue: { findAll } }],
    })
      .overrideGuard(ProvisioningTokenGuard)
      .useValue({ canActivate: () => true })
      .compile()
    controller = module.get(AcademicYearInternalController)
  })

  it('lists non-deleted academic years sorted descending by startYear', async () => {
    findAll.mockResolvedValue({
      data: [
        {
          id: 'ay-2024',
          name: '2024/2025',
          startYear: 2024,
          isActive: false,
          deletedAt: null,
        },
        {
          id: 'ay-deleted',
          name: '2027/2028',
          startYear: 2027,
          isActive: false,
          deletedAt: new Date('2026-01-01T00:00:00.000Z'),
        },
        {
          id: 'ay-2026',
          name: '2026/2027',
          startYear: 2026,
          isActive: true,
          deletedAt: null,
        },
        {
          id: 'ay-2025',
          name: '2025/2026',
          startYear: 2025,
          isActive: false,
          deletedAt: null,
        },
      ],
      total: 4,
      page: 1,
      limit: 200,
    })

    const result = await controller.list()

    expect(findAll).toHaveBeenCalledWith({ page: 1, limit: 200 })
    expect(result).toEqual({
      data: [
        { id: 'ay-2026', name: '2026/2027' },
        { id: 'ay-2025', name: '2025/2026' },
        { id: 'ay-2024', name: '2024/2025' },
      ],
    })
  })
})
