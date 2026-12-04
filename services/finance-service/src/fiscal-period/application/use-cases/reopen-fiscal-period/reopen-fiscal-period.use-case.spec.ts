import {
  BadRequestException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { FiscalPeriod } from '../../../domain/entities/fiscal-period.entity.js'
import type { IFiscalPeriodRepository } from '../../../domain/repositories/fiscal-period.repository.js'
import { ReopenFiscalPeriodUseCase } from './reopen-fiscal-period.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

describe('ReopenFiscalPeriodUseCase', () => {
  it('reopens closed period with trimmed reason and writes audit log', async () => {
    const reopened: FiscalPeriod = {
      id: 'p-1',
      year: 2026,
      month: 11,
      status: 'OPEN',
      closedBy: ACTOR_ID,
      closedAt: new Date('2026-11-30T00:00:00.000Z'),
      reopenReason: 'Koreksi kuitansi tertinggal',
      reopenedBy: ACTOR_ID,
      reopenedAt: new Date('2026-12-01T00:00:00.000Z'),
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    }
    const repo = {
      findAll: vi.fn(),
      close: vi.fn(),
      reopen: vi.fn().mockResolvedValue(reopened),
    } satisfies IFiscalPeriodRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new ReopenFiscalPeriodUseCase(repo, auditLog)
    const result = await useCase.execute({
      year: 2026,
      month: 11,
      reopenReason: '  Koreksi kuitansi tertinggal  ',
      actorId: ACTOR_ID,
    })

    expect(result).toEqual(reopened)
    expect(repo.reopen).toHaveBeenCalledWith({
      year: 2026,
      month: 11,
      reopenReason: 'Koreksi kuitansi tertinggal',
      actorId: ACTOR_ID,
    })
    expect(auditLog.create).toHaveBeenCalledWith({
      userId: ACTOR_ID,
      action: 'finance-periods.reopen',
      resource: 'finance-periods',
      resourceId: 'p-1',
      metadata: {
        year: 2026,
        month: 11,
        reopenReason: 'Koreksi kuitansi tertinggal',
      },
    })
  })

  it('rejects empty or whitespace reopenReason', async () => {
    const repo = {
      findAll: vi.fn(),
      close: vi.fn(),
      reopen: vi.fn(),
    } satisfies IFiscalPeriodRepository
    const auditLog: IAuditLogPort = {
      create: vi.fn().mockResolvedValue(undefined),
    }

    const useCase = new ReopenFiscalPeriodUseCase(repo, auditLog)

    await expect(
      useCase.execute({
        year: 2026,
        month: 11,
        reopenReason: '   ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)
    expect(repo.reopen).not.toHaveBeenCalled()
    expect(auditLog.create).not.toHaveBeenCalled()
  })

  it('still returns the reopened period and logs an error when audit log fails', async () => {
    const reopened: FiscalPeriod = {
      id: 'p-1',
      year: 2026,
      month: 11,
      status: 'OPEN',
      closedBy: ACTOR_ID,
      closedAt: new Date('2026-11-30T00:00:00.000Z'),
      reopenReason: 'Koreksi',
      reopenedBy: ACTOR_ID,
      reopenedAt: new Date('2026-12-01T00:00:00.000Z'),
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    }
    const repo = {
      findAll: vi.fn(),
      close: vi.fn(),
      reopen: vi.fn().mockResolvedValue(reopened),
    } satisfies IFiscalPeriodRepository
    const auditLog: IAuditLogPort = {
      create: vi
        .fn()
        .mockRejectedValue(
          new ServiceUnavailableException('identity-service down'),
        ),
    }
    const errorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    try {
      const useCase = new ReopenFiscalPeriodUseCase(repo, auditLog)
      const result = await useCase.execute({
        year: 2026,
        month: 11,
        reopenReason: 'Koreksi',
        actorId: ACTOR_ID,
      })

      expect(result).toEqual(reopened)
      expect(errorSpy).toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})
