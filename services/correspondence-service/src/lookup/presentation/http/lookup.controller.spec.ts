import { PERMISSIONS_ANY_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { GetLookupContextUseCase } from '../../application/use-cases/get-context/get-context.use-case.js'
import type { SearchEmployeesUseCase } from '../../application/use-cases/search-employees/search-employees.use-case.js'
import type { SearchStudentsUseCase } from '../../application/use-cases/search-students/search-students.use-case.js'
import { LookupController } from './lookup.controller.js'

describe('LookupController', () => {
  it('allows correspondence-dispositions.read on getContext()', () => {
    const permissions = Reflect.getMetadata(
      PERMISSIONS_ANY_KEY,
      LookupController.prototype.getContext,
    ) as string[] | undefined
    expect(permissions).toEqual(
      expect.arrayContaining([
        'correspondence-letters.read',
        'correspondence-settings.read',
        'correspondence-incoming.read',
        'correspondence-dispositions.read-own',
        'correspondence-dispositions.read',
      ]),
    )
  })

  it('returns context, student lookup envelope without PII, and employee lookup envelope', async () => {
    const controller = new LookupController(
      {
        execute: vi.fn().mockResolvedValue({
          activeAcademicYearName: '2026/2027',
          schoolProfile: {
            name: 'MTs 241',
            email: null,
            phone: null,
            nsm: '121232050001',
            npsn: null,
            address: 'Garut',
          },
          degraded: false,
        }),
      } as unknown as GetLookupContextUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'stu-1',
              userId: 'u-1',
              name: 'Zaid',
              nis: '24001',
              nisn: '0011223344',
              gender: 'MALE',
              birthPlace: 'Garut',
              birthDate: '2012-01-10T00:00:00.000Z',
              classroomName: '7A',
            },
          ],
          degraded: true,
        }),
      } as unknown as SearchStudentsUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'emp-1',
              userId: 'u-2',
              name: 'Ahmad',
              nip: '1980',
              positions: ['Kepala Madrasah'],
            },
          ],
          degraded: false,
        }),
      } as unknown as SearchEmployeesUseCase,
    )

    const context = await controller.getContext()
    expect(context).toEqual({
      activeAcademicYearName: '2026/2027',
      schoolProfile: {
        name: 'MTs 241',
        email: null,
        phone: null,
        nsm: '121232050001',
        npsn: null,
        address: 'Garut',
      },
      degraded: false,
    })

    const students = await controller.searchStudents({ search: 'Zaid' })
    expect(students).toEqual({
      data: [
        {
          id: 'stu-1',
          userId: 'u-1',
          name: 'Zaid',
          nis: '24001',
          nisn: '0011223344',
          gender: 'MALE',
          birthPlace: 'Garut',
          birthDate: '2012-01-10T00:00:00.000Z',
          classroomName: '7A',
        },
      ],
      meta: { degraded: true },
    })

    const employees = await controller.searchEmployees({
      search: 'Ahmad',
      limit: 10,
    })
    expect(employees).toEqual({
      data: [
        {
          id: 'emp-1',
          userId: 'u-2',
          name: 'Ahmad',
          nip: '1980',
          positions: ['Kepala Madrasah'],
        },
      ],
      meta: { degraded: false },
    })
  })
})
