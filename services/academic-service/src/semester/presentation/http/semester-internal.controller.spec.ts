import { Test } from '@nestjs/testing'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { ISemesterRepository } from '../../domain/repositories/semester.repository.js'
import { SemesterInternalController } from './semester-internal.controller.js'

describe('SemesterInternalController dates', () => {
  const findAll = vi.fn()
  let controller: SemesterInternalController

  beforeEach(async () => {
    findAll.mockReset()
    const module = await Test.createTestingModule({
      controllers: [SemesterInternalController],
      providers: [{ provide: ISemesterRepository, useValue: { findAll } }],
    })
      .overrideGuard(ProvisioningTokenGuard)
      .useValue({ canActivate: () => true })
      .compile()
    controller = module.get(SemesterInternalController)
  })

  it('returns the semester dates as ISO dates, null when unset', async () => {
    findAll.mockResolvedValue({
      data: [
        {
          id: 's1',
          academicYearId: 'y1',
          startDate: new Date('2026-07-13T00:00:00.000Z'),
          endDate: new Date('2026-12-19T00:00:00.000Z'),
          type: { id: 't1', name: 'Ganjil', sequence: 1 },
        },
        {
          id: 's2',
          academicYearId: 'y1',
          startDate: null,
          endDate: null,
          type: { id: 't2', name: 'Genap', sequence: 2 },
        },
      ],
    })

    const result = await controller.byAcademicYear('y1')

    expect(result.data.map((semester) => semester.sequence)).toEqual([2, 1])
    const first = result.data.find((semester) => semester.sequence === 1)
    expect(first?.startDate).toBe('2026-07-13')
    expect(first?.endDate).toBe('2026-12-19')
    const second = result.data.find((semester) => semester.sequence === 2)
    expect(second?.startDate).toBeNull()
    expect(second?.endDate).toBeNull()
  })

  it('lists non-deleted semesters sorted descending by academicYearName and sequence', async () => {
    findAll.mockResolvedValue({
      data: [
        {
          id: 's-2024-1',
          academicYearId: 'y-2024',
          isActive: false,
          startDate: new Date('2024-07-15T00:00:00.000Z'),
          endDate: new Date('2024-12-20T00:00:00.000Z'),
          deletedAt: null,
          academicYear: { id: 'y-2024', name: '2024/2025' },
          type: { id: 't-1', name: 'Ganjil', sequence: 1 },
        },
        {
          id: 's-deleted',
          academicYearId: 'y-2026',
          isActive: false,
          startDate: null,
          endDate: null,
          deletedAt: new Date('2026-01-01T00:00:00.000Z'),
          academicYear: { id: 'y-2026', name: '2026/2027' },
          type: { id: 't-1', name: 'Ganjil', sequence: 1 },
        },
        {
          id: 's-2025-1',
          academicYearId: 'y-2025',
          isActive: false,
          startDate: new Date('2025-07-14T00:00:00.000Z'),
          endDate: new Date('2025-12-19T00:00:00.000Z'),
          deletedAt: null,
          academicYear: { id: 'y-2025', name: '2025/2026' },
          type: { id: 't-1', name: 'Ganjil', sequence: 1 },
        },
        {
          id: 's-2025-2',
          academicYearId: 'y-2025',
          isActive: true,
          startDate: new Date('2026-01-05T00:00:00.000Z'),
          endDate: new Date('2026-06-20T00:00:00.000Z'),
          deletedAt: null,
          academicYear: { id: 'y-2025', name: '2025/2026' },
          type: { id: 't-2', name: 'Genap', sequence: 2 },
        },
        {
          id: 's-2024-2',
          academicYearId: 'y-2024',
          isActive: false,
          startDate: null,
          endDate: null,
          deletedAt: null,
          academicYear: { id: 'y-2024', name: '2024/2025' },
          type: { id: 't-2', name: 'Genap', sequence: 2 },
        },
      ],
      total: 5,
      page: 1,
      limit: 200,
    })

    const result = await controller.list()

    expect(findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 200,
      includeCounts: false,
    })
    expect(result.data.map((semester) => semester.id)).toEqual([
      's-2025-2',
      's-2025-1',
      's-2024-2',
      's-2024-1',
    ])
    expect(result.data[0]).toEqual({
      id: 's-2025-2',
      academicYearId: 'y-2025',
      academicYearName: '2025/2026',
      typeId: 't-2',
      typeName: 'Genap',
      isActive: true,
      startDate: '2026-01-05',
      endDate: '2026-06-20',
      sequence: 2,
    })
  })
})
