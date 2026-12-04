import { ConflictException } from '@nestjs/common'
import type { PrismaService } from '../../../../core/database/prisma.service.js'
import { Prisma } from '../../../../generated/prisma/client.js'
import type { LedgerTx } from '../../../../ledger/domain/ledger.port.js'
import {
  BILL_SORT_KEYS,
  type BillSortKey,
  type SortOrder,
} from '../../../domain/repositories/bill.repository.js'
import { PrismaBillRepository } from './prisma-bill.repository.js'

const NOW = new Date('2026-12-04T00:00:00.000Z')

function makeBillRow(overrides?: Record<string, unknown>) {
  return {
    id: 'bill-1',
    billNumber: 'INV-202612-0001',
    payerUserId: 'user-1',
    payerKind: 'STUDENT',
    payerNameSnapshot: 'Ahmad',
    payerCodeSnapshot: '2026001',
    admissionApplicationId: null,
    studentId: 'st-1',
    academicYearId: 'ay-1',
    semesterId: null,
    periodYear: 2026,
    periodMonth: 12,
    issueDate: NOW,
    dueDate: null,
    isOpeningBalance: false,
    feePackageId: null,
    totalAmount: { toString: () => '150000.00' },
    waivedAmount: { toString: () => '0.00' },
    writtenOffAmount: { toString: () => '0.00' },
    paidAmount: { toString: () => '0.00' },
    status: 'OPEN',
    maxInstallmentSemesters: null,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'j-1',
    createdBy: 'actor-1',
    createdAt: NOW,
    updatedAt: NOW,
    items: [
      {
        id: 'item-1',
        billId: 'bill-1',
        payerUserId: 'user-1',
        feeTypeId: 'ft-1',
        fundId: 'fund-spp',
        categoryId: 'cat-spp',
        receivableCoaId: 'coa-1201',
        revenueCoaId: 'coa-4101',
        description: 'SPP Bulanan',
        periodYear: 2026,
        periodMonth: 12,
        amount: { toString: () => '150000.00' },
        waivedAmount: { toString: () => '0.00' },
        writtenOffAmount: { toString: () => '0.00' },
        paidAmount: { toString: () => '0.00' },
        isVoided: false,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ],
    adjustments: [],
    ...overrides,
  }
}

describe('PrismaBillRepository', () => {
  it.each<[BillSortKey, SortOrder]>([
    ['issueDate', 'asc'],
    ['issueDate', 'desc'],
    ['dueDate', 'asc'],
    ['dueDate', 'desc'],
    ['billNumber', 'asc'],
    ['billNumber', 'desc'],
    ['totalAmount', 'asc'],
    ['totalAmount', 'desc'],
    ['createdAt', 'asc'],
    ['createdAt', 'desc'],
  ])(
    'appends id as secondary sort key for sortBy=%s and sortOrder=%s',
    async (sortBy, sortOrder) => {
      expect(BILL_SORT_KEYS).toContain(sortBy)
      const studentBill = {
        findMany: vi.fn().mockResolvedValue([makeBillRow()]),
        count: vi.fn().mockResolvedValue(1),
      }
      const repo = new PrismaBillRepository({
        studentBill,
      } as unknown as PrismaService)

      await repo.findPaginated({
        page: 1,
        limit: 10,
        sortBy,
        sortOrder,
      })

      expect(studentBill.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ [sortBy]: sortOrder }, { id: sortOrder }],
        }),
      )
    },
  )

  it('builds filters for overdueOnly, fundId, isOpeningBalance, and search', async () => {
    const studentBill = {
      findMany: vi.fn().mockResolvedValue([makeBillRow()]),
      count: vi.fn().mockResolvedValue(1),
    }
    const repo = new PrismaBillRepository({
      studentBill,
    } as unknown as PrismaService)
    const todayWib = new Date('2026-12-05T00:00:00.000Z')

    await repo.findPaginated({
      page: 2,
      limit: 15,
      sortBy: 'issueDate',
      sortOrder: 'desc',
      fundId: 'fund-spp',
      overdueOnly: true,
      todayWib,
      isOpeningBalance: false,
      search: 'Ahmad',
    })

    expect(studentBill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 15,
        take: 15,
        where: expect.objectContaining({
          isOpeningBalance: false,
          dueDate: { lt: todayWib },
          status: { in: ['OPEN', 'PARTIAL'] },
          items: { some: { fundId: 'fund-spp' } },
          OR: [
            { billNumber: { contains: 'Ahmad', mode: 'insensitive' } },
            { payerNameSnapshot: { contains: 'Ahmad', mode: 'insensitive' } },
            { payerCodeSnapshot: { contains: 'Ahmad', mode: 'insensitive' } },
            { note: { contains: 'Ahmad', mode: 'insensitive' } },
          ],
        }),
      }),
    )
  })

  it('locks row FOR UPDATE in findByIdForUpdate, maps monthly P2002 to 409 ConflictException, and rethrows other P2002 errors', async () => {
    const monthlyP2002 = new Prisma.PrismaClientKnownRequestError('Duplicate', {
      code: 'P2002',
      clientVersion: '7.0.0',
      meta: { target: 'student_bill_items_monthly_unique' },
    })
    const billNumberP2002 = new Prisma.PrismaClientKnownRequestError(
      'Duplicate bill number',
      {
        code: 'P2002',
        clientVersion: '7.0.0',
        meta: { target: ['bill_number'] },
      },
    )
    const txClient = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: 'bill-1' }]),
      studentBill: {
        findUnique: vi.fn().mockResolvedValue(makeBillRow()),
        create: vi
          .fn()
          .mockRejectedValueOnce(monthlyP2002)
          .mockRejectedValueOnce(billNumberP2002),
      },
    }
    const repo = new PrismaBillRepository({} as PrismaService)
    const tx = txClient as unknown as LedgerTx

    const locked = await repo.findByIdForUpdate('bill-1', tx)
    expect(locked?.id).toBe('bill-1')
    expect(txClient.$queryRaw).toHaveBeenCalled()

    const input = {
      id: 'bill-1',
      billNumber: 'INV-202612-0001',
      payerUserId: 'user-1',
      payerKind: 'STUDENT' as const,
      payerNameSnapshot: 'Ahmad',
      payerCodeSnapshot: '2026001',
      admissionApplicationId: null,
      studentId: 'st-1',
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
      status: 'OPEN' as const,
      maxInstallmentSemesters: null,
      note: null,
      issueJournalEntryId: 'j-1',
      createdBy: 'actor-1',
      items: [],
      adjustments: [],
    }

    await expect(repo.createBill(input, tx)).rejects.toThrow(ConflictException)
    await expect(repo.createBill(input, tx)).rejects.toBe(billNumberP2002)
  })

  it('marks bill VOIDED and sets isVoided: true on all bill items', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 })
    const update = vi.fn().mockResolvedValue(
      makeBillRow({
        status: 'VOIDED',
        voidReason: 'Salah',
        items: [{ ...makeBillRow().items[0], isVoided: true }],
      }),
    )
    const tx = {
      studentBillItem: { updateMany },
      studentBill: { update },
    } as unknown as LedgerTx

    const repo = new PrismaBillRepository({} as PrismaService)
    const result = await repo.markVoided(
      { id: 'bill-1', voidReason: 'Salah' },
      tx,
    )

    expect(updateMany).toHaveBeenCalledWith({
      where: { billId: 'bill-1' },
      data: { isVoided: true },
    })
    expect(result.status).toBe('VOIDED')
    expect(result.items[0]?.isVoided).toBe(true)
  })

  it('locks bills in ascending id order in findByIdsForUpdate, reads findByIds, and updates paid amounts via applyPaidAmounts', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ id: 'bill-a' }])
    const findMany = vi
      .fn()
      .mockResolvedValue([
        makeBillRow({ id: 'bill-a' }),
        makeBillRow({ id: 'bill-b' }),
      ])
    const itemUpdate = vi.fn().mockResolvedValue({})
    const billUpdate = vi
      .fn()
      .mockResolvedValue(
        makeBillRow({
          id: 'bill-a',
          status: 'PARTIAL',
          paidAmount: { toString: () => '50000.00' },
        }),
      )

    const tx = {
      $queryRaw: queryRaw,
      studentBill: { findMany, update: billUpdate },
      studentBillItem: { update: itemUpdate },
    } as unknown as LedgerTx

    const repo = new PrismaBillRepository({
      studentBill: { findMany },
    } as unknown as PrismaService)

    const emptyLocked = await repo.findByIdsForUpdate([], tx)
    expect(emptyLocked).toEqual([])
    expect(queryRaw).not.toHaveBeenCalled()

    const locked = await repo.findByIdsForUpdate(
      ['bill-b', 'bill-a', 'bill-b'],
      tx,
    )
    expect(locked).toHaveLength(2)
    expect(queryRaw).toHaveBeenCalledTimes(2)
    expect(queryRaw.mock.calls[0]?.[1]).toBe('bill-a')
    expect(queryRaw.mock.calls[1]?.[1]).toBe('bill-b')

    const found = await repo.findByIds(['bill-a'])
    expect(found).toHaveLength(2)

    const updated = await repo.applyPaidAmounts(
      [
        {
          billId: 'bill-a',
          newPaidAmountCents: 50_000_00n,
          newStatus: 'PARTIAL',
          items: [{ billItemId: 'item-1', newPaidAmountCents: 50_000_00n }],
        },
      ],
      tx,
    )
    expect(itemUpdate).toHaveBeenCalledWith({
      where: { id: 'item-1' },
      data: { paidAmount: '50000.00' },
    })
    expect(billUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'bill-a' },
        data: { paidAmount: '50000.00', status: 'PARTIAL' },
      }),
    )
    expect(updated[0]?.status).toBe('PARTIAL')
  })
})
