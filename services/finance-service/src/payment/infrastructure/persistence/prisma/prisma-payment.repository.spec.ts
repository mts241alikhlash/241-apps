import type { PrismaService } from '../../../../core/database/prisma.service.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import {
  PAYMENT_SORT_KEYS,
  type PaymentSortKey,
  type SortOrder,
} from '../../../domain/repositories/payment.repository.js'
import { PrismaPaymentRepository } from './prisma-payment.repository.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

function makePaymentRow(overrides?: Record<string, unknown>) {
  return {
    id: 'pay-1',
    receiptNumber: 'KWT-202612-0001',
    paymentDate: NOW,
    payerUserId: 'user-1',
    cashAccountId: 'cash-1',
    paymentMethod: 'CASH',
    totalAmount: { toString: () => '150000.00' },
    proofFileId: null,
    proofFile: null,
    note: null,
    status: 'POSTED',
    voidReason: null,
    receivedBy: 'actor-1',
    journalEntryId: 'j-1',
    createdAt: NOW,
    updatedAt: NOW,
    allocations: [
      {
        id: 'alloc-1',
        paymentId: 'pay-1',
        billId: 'bill-1',
        billItemId: 'item-1',
        amount: { toString: () => '150000.00' },
        createdAt: NOW,
      },
    ],
    ...overrides,
  }
}

describe('PrismaPaymentRepository', () => {
  it.each<[PaymentSortKey, SortOrder]>([
    ['paymentDate', 'asc'],
    ['paymentDate', 'desc'],
    ['receiptNumber', 'asc'],
    ['receiptNumber', 'desc'],
    ['totalAmount', 'asc'],
    ['totalAmount', 'desc'],
    ['createdAt', 'asc'],
    ['createdAt', 'desc'],
  ])(
    'appends id as secondary sort key for sortBy=%s and sortOrder=%s',
    async (sortBy, sortOrder) => {
      expect(PAYMENT_SORT_KEYS).toContain(sortBy)
      const studentPayment = {
        findMany: vi.fn().mockResolvedValue([makePaymentRow()]),
        count: vi.fn().mockResolvedValue(1),
      }
      const repo = new PrismaPaymentRepository({
        studentPayment,
      } as unknown as PrismaService)

      await repo.findPaginated({
        page: 1,
        limit: 10,
        sortBy,
        sortOrder,
      })

      expect(studentPayment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        }),
      )
    },
  )

  it('builds filters for payerUserId, cashAccountId, status, and exclusive upper date bound', async () => {
    const studentPayment = {
      findMany: vi.fn().mockResolvedValue([makePaymentRow()]),
      count: vi.fn().mockResolvedValue(1),
    }
    const repo = new PrismaPaymentRepository({
      studentPayment,
    } as unknown as PrismaService)

    const fromDate = new Date('2026-12-01T00:00:00.000Z')
    const toDate = new Date('2026-12-04T00:00:00.000Z')

    const res = await repo.findPaginated({
      page: 2,
      limit: 5,
      sortBy: 'paymentDate',
      sortOrder: 'desc',
      payerUserId: 'user-1',
      cashAccountId: 'cash-1',
      status: 'POSTED',
      fromDate,
      toDate,
    })

    expect(res.data[0]?.totalAmountCents).toBe(150_000_00n)
    expect(studentPayment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 5,
        take: 5,
        where: {
          payerUserId: 'user-1',
          cashAccountId: 'cash-1',
          status: 'POSTED',
          paymentDate: {
            gte: fromDate,
            lt: new Date('2026-12-05T00:00:00.000Z'),
          },
        },
      }),
    )
  })

  it('locks row FOR UPDATE in findByIdForUpdate and handles create, markVoided, and attachProofFile', async () => {
    const oldProof = {
      id: 'proof-old',
      originalName: 'old.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 10,
      storageKey: 'finance/proofs/proof-old',
      uploadedBy: 'actor-1',
      createdAt: NOW,
    }
    const newProof = {
      id: 'proof-new',
      originalName: 'new.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12,
      storageKey: 'finance/proofs/proof-new',
      uploadedBy: 'actor-1',
      createdAt: NOW,
    }

    const txClient = {
      $queryRaw: vi
        .fn()
        .mockResolvedValueOnce([{ id: 'pay-1' }])
        .mockResolvedValueOnce([]),
      studentPayment: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(makePaymentRow())
          .mockResolvedValueOnce({ proofFile: oldProof }),
        create: vi.fn().mockResolvedValue(makePaymentRow()),
        update: vi
          .fn()
          .mockResolvedValueOnce(
            makePaymentRow({ status: 'VOIDED', voidReason: 'Salah' }),
          )
          .mockResolvedValueOnce(
            makePaymentRow({ proofFileId: newProof.id, proofFile: newProof }),
          ),
        count: vi.fn().mockResolvedValue(0),
      },
      cashTransaction: {
        count: vi.fn().mockResolvedValue(0),
      },
      transferConfirmation: {
        count: vi.fn().mockResolvedValue(0),
      },
      financeProofFile: {
        create: vi.fn().mockResolvedValue(newProof),
        delete: vi.fn().mockResolvedValue(oldProof),
      },
    }

    const repo = new PrismaPaymentRepository({} as PrismaService)
    const tx = txClient as unknown as LedgerTx

    const locked = await repo.findByIdForUpdate('pay-1', tx)
    expect(locked?.id).toBe('pay-1')
    expect(await repo.findByIdForUpdate('pay-missing', tx)).toBeNull()

    const created = await repo.create(
      {
        id: 'pay-1',
        receiptNumber: 'KWT-202612-0001',
        paymentDate: NOW,
        payerUserId: 'user-1',
        cashAccountId: 'cash-1',
        paymentMethod: 'CASH',
        totalAmountCents: 150_000_00n,
        note: null,
        receivedBy: 'actor-1',
        journalEntryId: 'j-1',
        allocations: [
          {
            id: 'alloc-1',
            billId: 'bill-1',
            billItemId: 'item-1',
            amountCents: 150_000_00n,
          },
        ],
      },
      tx,
    )
    expect(created.receiptNumber).toBe('KWT-202612-0001')

    const voided = await repo.markVoided(
      { id: 'pay-1', voidReason: 'Salah' },
      tx,
    )
    expect(voided.status).toBe('VOIDED')

    const attached = await repo.attachProofFile(
      {
        paymentId: 'pay-1',
        proofFile: {
          id: newProof.id,
          originalName: newProof.originalName,
          mimeType: newProof.mimeType,
          sizeBytes: newProof.sizeBytes,
          storageKey: newProof.storageKey,
          uploadedBy: newProof.uploadedBy,
        },
      },
      tx,
    )
    expect(attached.payment.proofFileId).toBe(newProof.id)
    expect(attached.replacedStorageKey).toBe('finance/proofs/proof-old')
    expect(txClient.financeProofFile.delete).toHaveBeenCalledWith({
      where: { id: 'proof-old' },
    })
  })
})
