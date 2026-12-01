import type { IEmployeeIdentityReadPort } from '../../domain/repositories/employee-identity-read.port.js'
import { EmployeeInternalController } from './employee-internal.controller.js'

describe('EmployeeInternalController numbers', () => {
  it('answers the NIP and NUPTK of an account', async () => {
    const findNumbersByUserId = vi
      .fn()
      .mockResolvedValue({ nip: null, nuptk: '55' })
    const controller = new EmployeeInternalController({
      findNumbersByUserId,
    } as unknown as IEmployeeIdentityReadPort)

    await expect(controller.numbers('u1')).resolves.toEqual({
      data: { nip: null, nuptk: '55' },
    })
    expect(findNumbersByUserId).toHaveBeenCalledWith('u1')
  })
})
