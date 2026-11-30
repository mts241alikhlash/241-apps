import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../../platform/employee-identity/employee-identity.port.js'
import { ListHomeroomClassroomsUseCase } from './list-homeroom-classrooms.use-case.js'

const caller = { id: 'user-1', permissions: ['homeroom-records.read'] }

function build(options: {
  employeeId: string | null
  classrooms: { id: string; code: string; name: string | null }[]
}) {
  const findEmployeeIdByUserId = vi.fn().mockResolvedValue(options.employeeId)
  const listSupervisedClassrooms = vi.fn().mockResolvedValue(options.classrooms)
  const listSemesterClassrooms = vi.fn().mockResolvedValue([
    { id: 'cls-1', code: '7A', name: null },
    { id: 'cls-2', code: '7B', name: null },
  ])
  const findActiveSemester = vi.fn().mockResolvedValue({
    id: 'sem-1',
    academicYearId: 'ay-1',
    typeName: 'Ganjil',
  })
  const findSemester = vi.fn().mockResolvedValue({
    id: 'sem-0',
    academicYearName: '2025/2026',
    typeName: 'Genap',
  })

  return {
    useCase: new ListHomeroomClassroomsUseCase(
      { findEmployeeIdByUserId } as unknown as IEmployeeIdentityReadPort,
      {
        findActiveSemester,
        findSemester,
        listSupervisedClassrooms,
        listSemesterClassrooms,
      } as unknown as IAcademicLookupPort,
    ),
    findEmployeeIdByUserId,
    listSupervisedClassrooms,
    listSemesterClassrooms,
  }
}

describe('ListHomeroomClassroomsUseCase', () => {
  it('lists the classrooms the caller is homeroom teacher of in the active term', async () => {
    const { useCase, listSupervisedClassrooms } = build({
      employeeId: 'emp-1',
      classrooms: [{ id: 'cls-1', code: '7A', name: 'Kelas 7A' }],
    })

    await expect(useCase.execute(caller)).resolves.toEqual([
      { id: 'cls-1', code: '7A', name: 'Kelas 7A' },
    ])
    expect(listSupervisedClassrooms).toHaveBeenCalledWith('emp-1', 'sem-1')
  })

  it('uses the semester asked for', async () => {
    const { useCase, listSupervisedClassrooms } = build({
      employeeId: 'emp-1',
      classrooms: [],
    })

    await useCase.execute(caller, 'sem-0')

    expect(listSupervisedClassrooms).toHaveBeenCalledWith('emp-1', 'sem-0')
  })

  it('returns nothing for a caller with no employee record', async () => {
    const { useCase, listSupervisedClassrooms } = build({
      employeeId: null,
      classrooms: [{ id: 'cls-1', code: '7A', name: null }],
    })

    await expect(useCase.execute(caller)).resolves.toEqual([])
    expect(listSupervisedClassrooms).not.toHaveBeenCalled()
  })

  it('lists every classroom of the term for a caller who may read all homeroom records', async () => {
    const {
      useCase,
      findEmployeeIdByUserId,
      listSupervisedClassrooms,
      listSemesterClassrooms,
    } = build({ employeeId: null, classrooms: [] })

    await expect(
      useCase.execute(
        { id: 'admin-1', permissions: ['homeroom-records.read-all'] },
        'sem-0',
      ),
    ).resolves.toEqual([
      { id: 'cls-1', code: '7A', name: null },
      { id: 'cls-2', code: '7B', name: null },
    ])
    expect(listSemesterClassrooms).toHaveBeenCalledWith('sem-0')
    expect(findEmployeeIdByUserId).not.toHaveBeenCalled()
    expect(listSupervisedClassrooms).not.toHaveBeenCalled()
  })
})
