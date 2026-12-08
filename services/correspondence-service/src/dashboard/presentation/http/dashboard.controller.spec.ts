import type { GetDashboardUseCase } from '../../application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardController } from './dashboard.controller.js'

describe('DashboardController', () => {
  it('delegates year query to GetDashboardUseCase and maps response DTO', async () => {
    const execute = vi.fn().mockResolvedValue({
      year: 2026,
      outgoingIssuedCount: 5,
      outgoingDraftCount: 2,
      outgoingReservedCount: 1,
      incomingCount: 0,
      pendingDispositionCount: 0,
    })
    const controller = new DashboardController({
      execute,
    } as unknown as GetDashboardUseCase)

    const summary = await controller.getSummary({ year: 2026 })
    expect(execute).toHaveBeenCalledWith(2026)
    expect(summary).toEqual({
      year: 2026,
      outgoingIssuedCount: 5,
      outgoingDraftCount: 2,
      outgoingReservedCount: 1,
      incomingCount: 0,
      pendingDispositionCount: 0,
    })
  })
})
