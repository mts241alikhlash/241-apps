import { ConfigService } from '@nestjs/config'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { CreateCashTransferUseCase } from '../../application/use-cases/create-cash-transfer/create-cash-transfer.use-case.js'
import type { CreateFundTransferUseCase } from '../../application/use-cases/create-fund-transfer/create-fund-transfer.use-case.js'
import type { ListCashTransfersUseCase } from '../../application/use-cases/list-cash-transfers/list-cash-transfers.use-case.js'
import type { ListFundTransfersUseCase } from '../../application/use-cases/list-fund-transfers/list-fund-transfers.use-case.js'
import type { VoidCashTransferUseCase } from '../../application/use-cases/void-cash-transfer/void-cash-transfer.use-case.js'
import type { VoidFundTransferUseCase } from '../../application/use-cases/void-fund-transfer/void-fund-transfer.use-case.js'
import type { CashTransferRecord } from '../../domain/entities/cash-transfer.entity.js'
import type { FundTransferRecord } from '../../domain/entities/fund-transfer.entity.js'
import { CashTransferController } from './cash-transfer.controller.js'
import { FundTransferController } from './fund-transfer.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: 'session-1',
  roles: ['TREASURER'],
}

const NOW = new Date('2026-12-04T00:00:00.000Z')

const SAMPLE_CASH_TRANSFER: CashTransferRecord = {
  id: 'ct-1',
  documentNumber: 'KT-202612-0001',
  transferDate: NOW,
  fromCashAccountId: 'cash-1',
  toCashAccountId: 'cash-2',
  fundId: 'fund-1',
  amountCents: 500_000_00n,
  description: 'Setor bank',
  status: 'POSTED',
  createdBy: ACTOR.id,
  voidReason: null,
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
}

const SAMPLE_FUND_TRANSFER: FundTransferRecord = {
  id: 'ft-1',
  documentNumber: 'KT-202612-0002',
  transferDate: NOW,
  cashAccountId: 'cash-1',
  fromFundId: 'fund-1',
  toFundId: 'fund-2',
  amountCents: 300_000_00n,
  description: 'Subsidi ujian',
  status: 'POSTED',
  createdBy: ACTOR.id,
  voidReason: null,
  journalEntryId: 'j-2',
  createdAt: NOW,
  updatedAt: NOW,
}

describe('CashTransferController & FundTransferController', () => {
  it('maps cash transfer list, create, and void with WIB date parsing', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_CASH_TRANSFER],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_CASH_TRANSFER)
    const voidExecute = vi
      .fn()
      .mockResolvedValue({ ...SAMPLE_CASH_TRANSFER, status: 'VOIDED' })

    const controller = new CashTransferController(
      { execute: listExecute } as unknown as ListCashTransfersUseCase,
      { execute: createExecute } as unknown as CreateCashTransferUseCase,
      { execute: voidExecute } as unknown as VoidCashTransferUseCase,
      config,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data[0].amount).toBe(500000)

    await controller.create(ACTOR, {
      transferDate: '2026-12-04T17:30:00.000Z',
      fromCashAccountId: 'cash-1',
      toCashAccountId: 'cash-2',
      fundId: 'fund-1',
      amount: 500000,
      description: 'Setor bank',
    })
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        transferDate: new Date('2026-12-05T00:00:00.000Z'),
        amountCents: 500_000_00n,
      }),
    )

    const voided = await controller.void(ACTOR, 'ct-1', { voidReason: 'Batal' })
    expect(voided.status).toBe('VOIDED')
  })

  it('maps fund transfer list, create, and void with WIB date parsing', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_FUND_TRANSFER],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_FUND_TRANSFER)
    const voidExecute = vi
      .fn()
      .mockResolvedValue({ ...SAMPLE_FUND_TRANSFER, status: 'VOIDED' })

    const controller = new FundTransferController(
      { execute: listExecute } as unknown as ListFundTransfersUseCase,
      { execute: createExecute } as unknown as CreateFundTransferUseCase,
      { execute: voidExecute } as unknown as VoidFundTransferUseCase,
      config,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data[0].amount).toBe(300000)

    await controller.create(ACTOR, {
      transferDate: '2026-12-04',
      cashAccountId: 'cash-1',
      fromFundId: 'fund-1',
      toFundId: 'fund-2',
      amount: 300000,
      description: 'Subsidi ujian',
    })
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        transferDate: new Date('2026-12-04T00:00:00.000Z'),
        amountCents: 300_000_00n,
      }),
    )

    const voided = await controller.void(ACTOR, 'ft-1', { voidReason: 'Batal' })
    expect(voided.status).toBe('VOIDED')
  })
})
