import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type { Account } from '../../../../account/domain/entities/account.entity.js'
import type { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import type {
  ILedgerPort,
  LedgerTx,
  PostJournalInput,
} from '../../../../ledger/domain/ledger.port.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type {
  CreateBillAdjustmentRepoInput,
  IBillRepository,
} from '../../../domain/repositories/bill.repository.js'
import { AdjustBillUseCase } from './adjust-bill.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const BASE_BILL: StudentBillRecord = {
  id: 'bill-1',
  billNumber: 'INV-202612-0001',
  payerUserId: 'user-1',
  payerKind: 'STUDENT',
  payerNameSnapshot: 'Ahmad',
  payerCodeSnapshot: '2026001',
  admissionApplicationId: null,
  studentId: 'student-1',
  academicYearId: 'ay-1',
  semesterId: null,
  periodYear: 2026,
  periodMonth: 12,
  issueDate: NOW,
  dueDate: null,
  isOpeningBalance: false,
  feePackageId: null,
  totalAmountCents: 150_000_00n,
  waivedAmountCents: 0n,
  writtenOffAmountCents: 0n,
  paidAmountCents: 50_000_00n,
  status: 'PARTIAL',
  maxInstallmentSemesters: null,
  note: null,
  voidReason: null,
  issueJournalEntryId: 'j-issue-1',
  createdBy: ACTOR_ID,
  createdAt: NOW,
  updatedAt: NOW,
  items: [
    {
      id: 'item-1',
      billId: 'bill-1',
      payerUserId: 'user-1',
      feeTypeId: 'ft-spp',
      fundId: 'fund-spp',
      categoryId: 'cat-spp',
      receivableCoaId: 'coa-1201',
      revenueCoaId: 'coa-4101',
      description: 'SPP Bulanan',
      periodYear: 2026,
      periodMonth: 12,
      amountCents: 150_000_00n,
      waivedAmountCents: 0n,
      writtenOffAmountCents: 0n,
      paidAmountCents: 50_000_00n,
      isVoided: false,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
  adjustments: [],
}

function makeAccount(id: string, code: string): Account {
  return {
    id,
    code,
    name: code,
    type: code === '4901' ? 'REVENUE' : 'EXPENSE',
    normalBalance: 'DEBIT',
    restriction: null,
    parentId: null,
    isPosting: true,
    isSystem: true,
    isActive: true,
    deletedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
  }
}

function createHarness(bill: StudentBillRecord | null = BASE_BILL) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const postedJournals: PostJournalInput[] = []

  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn((input: PostJournalInput) => {
      postedJournals.push(input)
      return Promise.resolve({
        id: 'j-adj-1',
        entryNumber: 'JU-202612-0002',
        entryDate: input.entryDate,
        description: input.description,
        sourceType: input.sourceType,
        sourceId: input.sourceId ?? null,
        sourceRef: null,
        status: 'POSTED' as const,
        reversesEntryId: null,
        reversedByEntryId: null,
        createdBy: input.createdBy,
        createdAt: NOW,
        lines: [],
      })
    }),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
  }

  const accounts: IAccountRepository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByCode: vi.fn((code: string) => {
      if (code === '4901')
        return Promise.resolve(makeAccount('coa-4901', '4901'))
      if (code === '5107')
        return Promise.resolve(makeAccount('coa-5107', '5107'))
      return Promise.resolve(null)
    }),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    softDelete: vi.fn(),
    allocateCashPostingAccount: vi.fn(),
    wouldCreateCycle: vi.fn(),
    getUsage: vi.fn(),
  }

  const bills: IBillRepository = {
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByIdForUpdate: vi.fn().mockResolvedValue(bill),
    findByIdsForUpdate: vi.fn(),
    acquireMonthlyLock: vi.fn(),
    findMonthlyBilledPayerUserIds: vi.fn(),
    createBill: vi.fn(),
    applyAdjustment: vi.fn((input: CreateBillAdjustmentRepoInput) =>
      Promise.resolve({
        ...(bill ?? BASE_BILL),
        waivedAmountCents: input.newBillWaivedAmountCents,
        writtenOffAmountCents: input.newBillWrittenOffAmountCents,
        status: input.newBillStatus,
      }),
    ),
    applyPaidAmounts: vi.fn(),
    markVoided: vi.fn(),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new AdjustBillUseCase(
    ledger,
    bills,
    accounts,
    auditLog,
    new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
  )

  return { useCase, bills, postedJournals, auditLog }
}

describe('AdjustBillUseCase', () => {
  it('posts BILL_WAIVER (Dr 4901 / Cr item.receivableCoaId) and settles partial bill to PAID when remaining hits 0', async () => {
    const { useCase, bills, postedJournals, auditLog } = createHarness()

    const updated = await useCase.execute({
      id: 'bill-1',
      kind: 'WAIVER',
      itemId: 'item-1',
      amountCents: 100_000_00n,
      reason: '  Keringanan akhir tahun  ',
      adjustmentDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(updated.status).toBe('PAID')
    expect(updated.waivedAmountCents).toBe(100_000_00n)
    expect(postedJournals[0]?.sourceType).toBe('BILL_WAIVER')
    expect(postedJournals[0]?.lines).toEqual([
      expect.objectContaining({
        accountId: 'coa-4901',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        debitCents: 100_000_00n,
        creditCents: 0n,
      }),
      expect.objectContaining({
        accountId: 'coa-1201',
        fundId: 'fund-spp',
        debitCents: 0n,
        creditCents: 100_000_00n,
      }),
    ])
    expect(bills.applyAdjustment).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'WAIVER',
        newBillStatus: 'PAID',
        newItemWaivedAmountCents: 100_000_00n,
      }),
      expect.anything(),
    )
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-bills.adjust' }),
    )
  })

  it('posts BILL_WRITEOFF (Dr 5107 / Cr item.receivableCoaId) and sets status WRITTEN_OFF', async () => {
    const { useCase, postedJournals } = createHarness({
      ...BASE_BILL,
      paidAmountCents: 0n,
      status: 'OPEN',
      items: [{ ...BASE_BILL.items[0], paidAmountCents: 0n }],
    })

    const updated = await useCase.execute({
      id: 'bill-1',
      kind: 'WRITEOFF',
      itemId: 'item-1',
      amountCents: 150_000_00n,
      reason: 'Santri pindah tanpa kabar',
      adjustmentDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(updated.status).toBe('WRITTEN_OFF')
    expect(postedJournals[0]?.sourceType).toBe('BILL_WRITEOFF')
    expect(postedJournals[0]?.lines[0]?.accountId).toBe('coa-5107')
    expect(postedJournals[0]?.lines[1]?.accountId).toBe('coa-1201')
  })

  it('rejects blank reason (400), missing bill/item (404), voided bill (409), and over-remaining amount (409)', async () => {
    const base = createHarness()
    await expect(
      base.useCase.execute({
        id: 'bill-1',
        kind: 'WAIVER',
        itemId: 'item-1',
        amountCents: 10_000_00n,
        reason: '   ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    await expect(
      base.useCase.execute({
        id: 'bill-1',
        kind: 'WAIVER',
        itemId: 'missing-item',
        amountCents: 10_000_00n,
        reason: 'Valid',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    await expect(
      base.useCase.execute({
        id: 'bill-1',
        kind: 'WAIVER',
        itemId: 'item-1',
        amountCents: 100_001_00n,
        reason: 'Exceeds remaining 100k',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)

    const missing = createHarness(null)
    await expect(
      missing.useCase.execute({
        id: 'missing',
        kind: 'WAIVER',
        itemId: 'item-1',
        amountCents: 10_000_00n,
        reason: 'Valid',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)

    const voided = createHarness({ ...BASE_BILL, status: 'VOIDED' })
    await expect(
      voided.useCase.execute({
        id: 'bill-1',
        kind: 'WAIVER',
        itemId: 'item-1',
        amountCents: 10_000_00n,
        reason: 'Valid',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)
  })
})
