import { PrismaInstitutionDashboardRepository } from './prisma-institution-dashboard.repository.js'

describe('PrismaInstitutionDashboardRepository.countReportCards', () => {
  it('asks student-service for at most 2000 enrollments', async () => {
    const search = vi.fn().mockResolvedValue([{ id: 'enr-1' }])
    const count = vi.fn().mockResolvedValue(1)
    const repository = new PrismaInstitutionDashboardRepository(
      { reportCard: { count } } as never,
      {} as never,
      { search } as never,
    )

    await repository.countReportCards('sem-1')

    const sent = search.mock.calls[0][0] as { limit: number }
    expect(sent.limit).toBeLessThanOrEqual(2000)
    expect(count).toHaveBeenCalledTimes(2)
  })
})
