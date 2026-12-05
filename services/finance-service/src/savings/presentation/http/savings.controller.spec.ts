import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { DepositSavingsUseCase } from '../../application/use-cases/deposit-savings/deposit-savings.use-case.js'
import type { ListSavingsAccountsUseCase } from '../../application/use-cases/list-savings-accounts/list-savings-accounts.use-case.js'
import type { ListStudentSavingsTransactionsUseCase } from '../../application/use-cases/list-student-savings-transactions/list-student-savings-transactions.use-case.js'
import type { VoidSavingsTransactionUseCase } from '../../application/use-cases/void-savings-transaction/void-savings-transaction.use-case.js'
import type { WithdrawSavingsUseCase } from '../../application/use-cases/withdraw-savings/withdraw-savings.use-case.js'
import type { StudentSavingsTransactionRecord } from '../../domain/entities/savings.entity.js'
import {
  DepositSavingsRequestDto,
  ListSavingsAccountsQueryDto,
  VoidSavingsTransactionRequestDto,
} from './dto/savings-request.dto.js'
import { SavingsController } from './savings.controller.js'

const ACTOR: AuthenticatedUser = {
  id: '11111111-1111-4111-8111-111111111111',
  sub: '11111111-1111-4111-8111-111111111111',
  identifier: 'bendahara',
  sessionId: 'session-1',
  roles: ['TREASURER'],
}

const NOW = new Date('2026-12-04T00:00:00.000Z')
const UUID_1 = '22222222-2222-4222-8222-222222222222'
const UUID_2 = '33333333-3333-4333-8333-333333333333'
const UUID_3 = '44444444-4444-4444-8444-444444444444'

const SAMPLE_TX: StudentSavingsTransactionRecord = {
  id: UUID_1,
  slipNumber: 'TAB-202612-0001',
  savingsAccountId: UUID_2,
  transactionDate: NOW,
  type: 'DEPOSIT',
  cashAccountId: UUID_3,
  amountCents: 100_000_00n,
  balanceAfterCents: 100_000_00n,
  note: 'Setoran',
  status: 'POSTED',
  voidReason: null,
  processedBy: ACTOR.id,
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
}

describe('SavingsController', () => {
  const reflector = new Reflector()

  it('enforces permissions, converts WIB dates & rupiah cents, and maps response DTOs', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const listAccountsExecute = vi.fn().mockResolvedValue({
      data: [
        {
          id: UUID_2,
          userId: UUID_1,
          studentId: UUID_3,
          studentNis: '241001',
          studentName: 'Ahmad',
          currentBalanceCents: 100_000_00n,
          isActive: true,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
      meta: {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
        totalSavingsLiabilityCents: 100_000_00n,
      },
    })
    const listTxExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_TX],
      meta: {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
        accountId: UUID_2,
        userId: UUID_1,
        studentId: UUID_3,
        studentNis: '241001',
        studentName: 'Ahmad',
        currentBalanceCents: 100_000_00n,
        isActive: true,
      },
    })
    const depositExecute = vi.fn().mockResolvedValue(SAMPLE_TX)
    const withdrawExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_TX,
      type: 'WITHDRAWAL',
      amountCents: 40_000_00n,
      balanceAfterCents: 60_000_00n,
    })
    const voidExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_TX,
      status: 'VOIDED',
      voidReason: 'Salah',
    })

    const controller = new SavingsController(
      { execute: listAccountsExecute } as unknown as ListSavingsAccountsUseCase,
      {
        execute: listTxExecute,
      } as unknown as ListStudentSavingsTransactionsUseCase,
      { execute: depositExecute } as unknown as DepositSavingsUseCase,
      { execute: withdrawExecute } as unknown as WithdrawSavingsUseCase,
      { execute: voidExecute } as unknown as VoidSavingsTransactionUseCase,
      config,
    )

    const accounts = await controller.listAccounts({ page: 1, limit: 10 })
    expect(accounts.data[0]?.currentBalance).toBe(100000)
    expect(accounts.data[0]?.studentNis).toBe('241001')
    expect(accounts.meta.totalSavingsLiability).toBe(100000)

    const txs = await controller.listTransactions(UUID_1, {
      page: 1,
      limit: 10,
    })
    expect(txs.data[0]?.amount).toBe(100000)
    expect(txs.meta.currentBalance).toBe(100000)

    const deposited = await controller.deposit(ACTOR, {
      userId: UUID_1,
      transactionDate: '2026-12-04T17:30:00.000Z',
      cashAccountId: UUID_3,
      amount: 100000,
      isOpeningBalance: true,
      note: 'Saldo awal',
    })
    expect(deposited.slipNumber).toBe('TAB-202612-0001')
    expect(depositExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: UUID_1,
        transactionDate: new Date('2026-12-05T00:00:00.000Z'),
        amountCents: 100_000_00n,
        isOpeningBalance: true,
        actorId: ACTOR.id,
      }),
    )

    const withdrawn = await controller.withdraw(ACTOR, {
      userId: UUID_1,
      transactionDate: '2026-12-04',
      cashAccountId: UUID_3,
      amount: 40000,
    })
    expect(withdrawn.balanceAfter).toBe(60000)
    expect(withdrawExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 40_000_00n,
        actorId: ACTOR.id,
      }),
    )

    const voided = await controller.voidTransaction(ACTOR, UUID_1, {
      voidReason: 'Salah',
      reversalDate: '2026-12-04',
    })
    expect(voided.status).toBe('VOIDED')
    expect(voidExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        id: UUID_1,
        voidReason: 'Salah',
        reversalDate: new Date('2026-12-04T00:00:00.000Z'),
        actorId: ACTOR.id,
      }),
    )

    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        SavingsController.prototype.listAccounts,
      ),
    ).toEqual(['finance-savings.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        SavingsController.prototype.listTransactions,
      ),
    ).toEqual(['finance-savings.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        SavingsController.prototype.deposit,
      ),
    ).toEqual(['finance-savings.transact'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        SavingsController.prototype.withdraw,
      ),
    ).toEqual(['finance-savings.transact'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        SavingsController.prototype.voidTransaction,
      ),
    ).toEqual(['finance-savings.void'])
  })

  it('rejects null on non-nullable optional DTO fields and accepts nullable note', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    })

    await expect(
      pipe.transform(
        {
          userId: UUID_1,
          transactionDate: '2026-12-04',
          cashAccountId: UUID_3,
          amount: 10000,
          isOpeningBalance: null,
        },
        { type: 'body', metatype: DepositSavingsRequestDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { voidReason: 'Salah', reversalDate: null },
        { type: 'body', metatype: VoidSavingsTransactionRequestDto },
      ),
    ).rejects.toThrow(BadRequestException)

    await expect(
      pipe.transform(
        { isActive: null },
        { type: 'query', metatype: ListSavingsAccountsQueryDto },
      ),
    ).rejects.toThrow(BadRequestException)

    const valid = await pipe.transform(
      {
        userId: UUID_1,
        transactionDate: '2026-12-04',
        cashAccountId: UUID_3,
        amount: 10000,
        note: null,
      },
      { type: 'body', metatype: DepositSavingsRequestDto },
    )
    expect(valid).toMatchObject({ note: null })
  })
})
