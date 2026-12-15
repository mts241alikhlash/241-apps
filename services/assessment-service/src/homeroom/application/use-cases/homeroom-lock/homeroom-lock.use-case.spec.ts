import { BadRequestException } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { PublishClassReportCardsUseCase } from '../../../../report-card/application/use-cases/publish-class-report-cards/publish-class-report-cards.use-case.js'
import type { UnpublishClassReportCardsUseCase } from '../../../../report-card/application/use-cases/unpublish-class-report-cards/unpublish-class-report-cards.use-case.js'
import type { HomeroomAccessService } from '../../services/homeroom-access.service.js'
import { HomeroomLockUseCase } from './homeroom-lock.use-case.js'

describe('HomeroomLockUseCase', () => {
  const caller = { id: 'u-1', permissions: ['homeroom-records.manage'] }

  function build(
    publishResult = {
      total: 10,
      published: 10,
      alreadyPublished: 0,
      withoutScores: 0,
    },
  ) {
    const access = {
      ensure: vi.fn().mockResolvedValue(undefined),
    } as unknown as HomeroomAccessService
    const academic = {
      findSemester: vi
        .fn()
        .mockResolvedValue({ id: 'sem-1', typeName: 'Ganjil' }),
    } as unknown as IAcademicLookupPort
    const publishClass = {
      execute: vi.fn().mockResolvedValue(publishResult),
    } as unknown as PublishClassReportCardsUseCase
    const unpublishClass = {
      execute: vi.fn().mockResolvedValue({ total: 10, unpublished: 10 }),
    } as unknown as UnpublishClassReportCardsUseCase
    return {
      useCase: new HomeroomLockUseCase(
        access,
        academic,
        publishClass,
        unpublishClass,
      ),
      access,
      publishClass,
      unpublishClass,
    }
  }

  it('publishes report cards and returns locked status', async () => {
    const { useCase, access } = build()

    const result = await useCase.lock(caller, 'cls-1', 'sem-1')

    expect(access.ensure).toHaveBeenCalledWith(
      caller,
      'cls-1',
      'sem-1',
      'manage',
    )
    expect(result).toMatchObject({
      classroomId: 'cls-1',
      semesterId: 'sem-1',
      isLocked: true,
      published: 10,
    })
  })

  it('rejects locking when no student has submitted scores', async () => {
    const { useCase } = build({
      total: 10,
      published: 0,
      alreadyPublished: 0,
      withoutScores: 10,
    })

    await expect(useCase.lock(caller, 'cls-1', 'sem-1')).rejects.toThrow(
      BadRequestException,
    )
  })

  it('unpublishes report cards and returns unlocked status', async () => {
    const { useCase } = build()

    const result = await useCase.unlock(caller, 'cls-1', 'sem-1')

    expect(result).toMatchObject({
      classroomId: 'cls-1',
      semesterId: 'sem-1',
      isLocked: false,
      unpublished: 10,
    })
  })
})
