import { BadRequestException, ConflictException } from '@nestjs/common'
import type { Fund } from '../../../domain/entities/fund.entity.js'
import type { IFundRepository } from '../../../domain/repositories/fund.repository.js'
import { CreateFundUseCase } from './create-fund.use-case.js'

function makeFund(overrides: Partial<Fund> = {}): Fund {
  return {
    id: 'fund-1',
    code: 'EKSTRA',
    name: 'Dana Ekstrakurikuler',
    restriction: 'RESTRICTED',
    kind: 'OPERATIONAL',
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 10,
    deletedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('CreateFundUseCase', () => {
  it('creates an OPERATIONAL non-system fund with zero initial balance', async () => {
    const repo = {
      findByCode: vi.fn().mockResolvedValue(null),
      create: vi.fn((input) =>
        Promise.resolve(
          makeFund({
            code: input.code,
            name: input.name,
            restriction: input.restriction,
            kind: input.kind,
            description: input.description,
            sortOrder: input.sortOrder,
          }),
        ),
      ),
    } as unknown as IFundRepository

    const useCase = new CreateFundUseCase(repo)
    const created = await useCase.execute({
      code: ' EKSTRA ',
      name: ' Dana Ekstrakurikuler ',
      restriction: 'RESTRICTED',
    })

    expect(created.code).toBe('EKSTRA')
    expect(created.kind).toBe('OPERATIONAL')
    expect(created.isSystem).toBe(false)
    expect(created.cashBalanceCents).toBe(0n)
  })

  it('forbids creating new SAVINGS funds via API', async () => {
    const repo = { findByCode: vi.fn() } as unknown as IFundRepository
    const useCase = new CreateFundUseCase(repo)

    await expect(
      useCase.execute({
        code: 'TABUNGAN_2',
        name: 'Tabungan Kedua',
        restriction: 'RESTRICTED',
        kind: 'SAVINGS',
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects duplicate fund code with 409', async () => {
    const repo = {
      findByCode: vi.fn().mockResolvedValue(makeFund({ code: 'SPP' })),
    } as unknown as IFundRepository
    const useCase = new CreateFundUseCase(repo)

    await expect(
      useCase.execute({
        code: 'SPP',
        name: 'SPP Duplicate',
        restriction: 'UNRESTRICTED',
      }),
    ).rejects.toThrow(ConflictException)
  })
})
