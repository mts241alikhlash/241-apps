import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import type { IBillRepository } from '../../../domain/repositories/bill.repository.js'
import { VoidBillUseCase } from './void-bill.use-case.js'

const ACTOR_ID = '11111111-1111-4111-8111-111111111111'
const NOW = new Date('2026-12-04T00:00:00.000Z')

const UNPAID_BILL: StudentBillRecord = {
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
  waivedAmountCents: 50_000_00n,
  writtenOffAmountCents: 0n,
  paidAmountCents: 0n,
  status: 'OPEN',
  maxInstallmentSemesters: null,
  note: null,
  voidReason: null,
  issueJournalEntryId: 'j-issue-1',
  createdBy: ACTOR_ID,
  createdAt: NOW,
  updatedAt: NOW,
  items: [],
  adjustments: [
    {
      id: 'adj-1',
      billId: 'bill-1',
      billItemId: 'item-1',
      kind: 'WAIVER',
      amountCents: 50_000_00n,
      reason: 'Potongan',
      approvedBy: ACTOR_ID,
      journalEntryId: 'j-waiver-1',
      createdAt: NOW,
    },
  ],
}

function createHarness(bill: StudentBillRecord | null = UNPAID_BILL) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn(),
    reverseJournal: vi.fn().mockResolvedValue({
      id: 'j-rev',
      entryNumber: 'JU-202612-0009',
      entryDate: NOW,
      description: 'Void',
      sourceType: 'REVERSAL',
      sourceId: 'bill-1',
      sourceRef: null,
      status: 'POSTED',
      reversesEntryId: null,
      reversedByEntryId: null,
      createdBy: ACTOR_ID,
      createdAt: NOW,
      lines: [],
    }),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn(),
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
    applyAdjustment: vi.fn(),
    applyPaidAmounts: vi.fn(),
    markVoided: vi.fn().mockResolvedValue({
      ...(bill ?? UNPAID_BILL),
      status: 'VOIDED',
      voidReason: 'Salah terbit',
    }),
  }

  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }

  const useCase = new VoidBillUseCase(ledger, bills, auditLog)
  return { useCase, ledger, bills, auditLog }
}

describe('VoidBillUseCase', () => {
  it('reverses adjustment journals then issue journal, marks voided, and logs audit', async () => {
    const { useCase, ledger, bills, auditLog } = createHarness()

    const voided = await useCase.execute({
      id: 'bill-1',
      voidReason: '  Salah terbit  ',
      reversalDate: NOW,
      actorId: ACTOR_ID,
    })

    expect(voided.status).toBe('VOIDED')
    expect(ledger.reverseJournal).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        journalEntryId: 'j-waiver-1',
        description: 'Salah terbit',
        checkBalances: false,
      }),
    )
    expect(ledger.reverseJournal).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        journalEntryId: 'j-issue-1',
        description: 'Salah terbit',
        checkBalances: false,
      }),
    )
    expect(bills.markVoided).toHaveBeenCalledWith(
      { id: 'bill-1', voidReason: 'Salah terbit' },
      expect.anything(),
    )
    expect(auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'finance-bills.void' }),
    )
  })

  it('rejects void when paidAmount > 0 (409 BILL_HAS_PAYMENTS), already VOIDED (409), blank reason (400), or missing (404)', async () => {
    const paid = createHarness({
      ...UNPAID_BILL,
      paidAmountCents: 10_000_00n,
      status: 'PARTIAL',
    })
    await expect(
      paid.useCase.execute({
        id: 'bill-1',
        voidReason: 'Cancel',
        actorId: ACTOR_ID,
      }),
    ).rejects.toMatchObject({ code: 'BILL_HAS_PAYMENTS' })

    const alreadyVoided = createHarness({ ...UNPAID_BILL, status: 'VOIDED' })
    await expect(
      alreadyVoided.useCase.execute({
        id: 'bill-1',
        voidReason: 'Cancel',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(ConflictException)

    await expect(
      paid.useCase.execute({
        id: 'bill-1',
        voidReason: '  ',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(BadRequestException)

    const missing = createHarness(null)
    await expect(
      missing.useCase.execute({
        id: 'missing',
        voidReason: 'Cancel',
        actorId: ACTOR_ID,
      }),
    ).rejects.toThrow(NotFoundException)
  })
})
