import { ForbiddenException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import { HomeroomAccessService } from './homeroom-access.service.js'

describe('HomeroomAccessService', () => {
  function build(options: { employeeId: string | null; supervises: boolean }) {
    const findEmployeeIdByUserId = vi.fn().mockResolvedValue(options.employeeId)
    const supervisesClassroom = vi.fn().mockResolvedValue(options.supervises)
    const service = new HomeroomAccessService(
      { findEmployeeIdByUserId } as unknown as IEmployeeIdentityReadPort,
      { supervisesClassroom } as unknown as IAcademicLookupPort,
    )
    return { service, supervisesClassroom }
  }

  const teacher = { id: 'user-1', permissions: ['homeroom-records.read'] }

  it('lets the homeroom teacher of the class in', async () => {
    const { service, supervisesClassroom } = build({
      employeeId: 'emp-1',
      supervises: true,
    })

    await expect(
      service.ensure(teacher, 'class-7a', 'sem-1', 'read'),
    ).resolves.toBeUndefined()
    expect(supervisesClassroom).toHaveBeenCalledWith(
      'emp-1',
      'class-7a',
      'sem-1',
    )
  })

  it('refuses another homeroom teacher with 403', async () => {
    const { service } = build({ employeeId: 'emp-2', supervises: false })

    await expect(
      service.ensure(teacher, 'class-7a', 'sem-1', 'manage'),
    ).rejects.toBeInstanceOf(ForbiddenException)
  })

  it('refuses a caller with no employee record with 403', async () => {
    const { service, supervisesClassroom } = build({
      employeeId: null,
      supervises: true,
    })

    await expect(
      service.ensure(teacher, 'class-7a', 'sem-1', 'read'),
    ).rejects.toBeInstanceOf(ForbiddenException)
    expect(supervisesClassroom).not.toHaveBeenCalled()
  })

  it('lets an admin with read-all into any class without a supervisor lookup', async () => {
    const { service, supervisesClassroom } = build({
      employeeId: null,
      supervises: false,
    })

    await service.ensure(
      { id: 'admin', permissions: ['homeroom-records.read-all'] },
      'class-8b',
      'sem-1',
      'read',
    )
    expect(supervisesClassroom).not.toHaveBeenCalled()
  })

  it('does not let read-all stand in for manage', async () => {
    const { service } = build({ employeeId: 'emp-2', supervises: false })

    await expect(
      service.ensure(
        { id: 'auditor', permissions: ['homeroom-records.read-all'] },
        'class-8b',
        'sem-1',
        'manage',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException)
  })

  it('lets an operator with manage-all save into any class', async () => {
    const { service } = build({ employeeId: null, supervises: false })

    await service.ensure(
      { id: 'op', permissions: ['homeroom-records.manage-all'] },
      'class-8b',
      'sem-1',
      'manage',
    )
  })
})
