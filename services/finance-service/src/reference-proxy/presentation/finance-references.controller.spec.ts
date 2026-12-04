import { Reflector } from '@nestjs/core'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import { FinanceReferencesController } from './finance-references.controller.js'

describe('FinanceReferencesController', () => {
  it('delegates academic-years and semesters to IAcademicLookupPort under finance-reports.read', async () => {
    const academicLookup = {
      activeAcademicYear: vi.fn(),
      listAcademicYears: vi
        .fn()
        .mockResolvedValue([{ id: 'ay-1', name: '2026/2027' }]),
      listSemesters: vi.fn().mockResolvedValue([
        {
          id: 'sem-1',
          academicYearId: 'ay-1',
          academicYearName: '2026/2027',
          typeId: 't-1',
          typeName: 'Ganjil',
          isActive: true,
          startDate: '2026-07-13',
          endDate: '2026-12-19',
          sequence: 1,
        },
      ]),
    } as unknown as IAcademicLookupPort

    const controller = new FinanceReferencesController(academicLookup)
    const reflector = new Reflector()

    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FinanceReferencesController.prototype.listAcademicYears,
      ),
    ).toEqual(['finance-reports.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        FinanceReferencesController.prototype.listSemesters,
      ),
    ).toEqual(['finance-reports.read'])

    const years = await controller.listAcademicYears()
    expect(years).toEqual([{ id: 'ay-1', name: '2026/2027' }])

    const semesters = await controller.listSemesters()
    expect(semesters).toHaveLength(1)
    expect(semesters[0].academicYearId).toBe('ay-1')
  })
})
