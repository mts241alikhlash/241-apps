import type { GetEmployeePublicSummaryUseCase } from '../../application/use-cases/get-employee-public-summary/get-employee-public-summary.use-case.js'
import type { IEmployeeIdentityReadPort } from '../../domain/repositories/employee-identity-read.port.js'
import { EmployeeInternalController } from './employee-internal.controller.js'

describe('EmployeeInternalController numbers', () => {
  it('answers the NIP and NUPTK of an account', async () => {
    const findNumbersByUserId = vi
      .fn()
      .mockResolvedValue({ nip: null, nuptk: '55' })
    const controller = new EmployeeInternalController(
      {
        findNumbersByUserId,
      } as unknown as IEmployeeIdentityReadPort,
      {} as unknown as GetEmployeePublicSummaryUseCase,
    )

    await expect(controller.numbers('u1')).resolves.toEqual({
      data: { nip: null, nuptk: '55' },
    })
    expect(findNumbersByUserId).toHaveBeenCalledWith('u1')
  })
})
