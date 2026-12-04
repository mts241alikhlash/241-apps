import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { AdjustBillUseCase } from '../../application/use-cases/adjust-bill/adjust-bill.use-case.js'
import type { BulkSppUseCase } from '../../application/use-cases/bulk-spp/bulk-spp.use-case.js'
import type { GetBillUseCase } from '../../application/use-cases/get-bill/get-bill.use-case.js'
import type { IssueBillUseCase } from '../../application/use-cases/issue-bill/issue-bill.use-case.js'
import type { ListBillsUseCase } from '../../application/use-cases/list-bills/list-bills.use-case.js'
import type { VoidBillUseCase } from '../../application/use-cases/void-bill/void-bill.use-case.js'
import type { StudentBillRecord } from '../../domain/entities/bill.entity.js'
import { BillWorkflowController } from './bill-workflow.controller.js'
import { BillController } from './bill.controller.js'
import {
  AdjustBillRequestDto,
  BulkSppRequestDto,
  IssueBillRequestDto,
  ListBillsQueryDto,
  VoidBillRequestDto,
} from './dto/bill-request.dto.js'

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

const SAMPLE_BILL: StudentBillRecord = {
  id: UUID_1,
  billNumber: 'INV-202612-0001',
  payerUserId: UUID_2,
  payerKind: 'STUDENT',
  payerNameSnapshot: 'Ahmad',
  payerCodeSnapshot: '2026001',
  admissionApplicationId: null,
  studentId: UUID_3,
  academicYearId: UUID_3,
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
  issueJournalEntryId: 'j-1',
  createdBy: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
  items: [
    {
      id: 'item-1',
      billId: UUID_1,
      payerUserId: UUID_2,
      feeTypeId: UUID_3,
      fundId: 'fund-spp',
      categoryId: 'cat-spp',
      receivableCoaId: 'coa-1201',
      revenueCoaId: 'coa-4101',
      description: 'SPP Bulanan',
      periodYear: 2026,
      periodMonth: 12,
      amountCents: 150_000_00n,
      waivedAmountCents: 50_000_00n,
      writtenOffAmountCents: 0n,
      paidAmountCents: 0n,
      isVoided: false,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
  adjustments: [],
}

describe('BillController & BillWorkflowController', () => {
  const reflector = new Reflector()

  it('enforces permissions, converts WIB dates & rupiah cents, and maps remainingAmount in DTOs', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_BILL],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const getExecute = vi.fn().mockResolvedValue(SAMPLE_BILL)
    const issueExecute = vi.fn().mockResolvedValue(SAMPLE_BILL)
    const bulkExecute = vi.fn().mockResolvedValue({
      createdCount: 1,
      skippedCount: 0,
      bills: [SAMPLE_BILL],
    })
    const adjustExecute = vi.fn().mockResolvedValue(SAMPLE_BILL)
    const voidExecute = vi.fn().mockResolvedValue(SAMPLE_BILL)

    const controller = new BillController(
      { execute: listExecute } as unknown as ListBillsUseCase,
      { execute: getExecute } as unknown as GetBillUseCase,
      { execute: issueExecute } as unknown as IssueBillUseCase,
      { execute: bulkExecute } as unknown as BulkSppUseCase,
      config,
    )
    const workflow = new BillWorkflowController(
      { execute: adjustExecute } as unknown as AdjustBillUseCase,
      { execute: voidExecute } as unknown as VoidBillUseCase,
      config,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data[0]?.totalAmount).toBe(150000)
    expect(listed.data[0]?.remainingAmount).toBe(100000)
    expect(listed.data[0]?.items[0]?.remainingAmount).toBe(100000)

    await controller.issue(ACTOR, {
      payerKind: 'STUDENT',
      payerUserId: UUID_2,
      feeTypeId: UUID_3,
      academicYearId: UUID_3,
      issueDate: '2026-12-04T17:30:00.000Z',
      amount: 150000,
    })
    expect(issueExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        issueDate: new Date('2026-12-05T00:00:00.000Z'),
        amountCents: 150_000_00n,
        actorId: ACTOR.id,
      }),
    )

    const bulkRes = await controller.bulkSpp(ACTOR, {
      feeTypeId: UUID_3,
      academicYearId: UUID_3,
      periodYear: 2026,
      periodMonth: 12,
    })
    expect(bulkRes.createdCount).toBe(1)

    await workflow.adjust(ACTOR, UUID_1, {
      kind: 'WAIVER',
      itemId: UUID_2,
      amount: 25000,
      reason: 'Potongan',
    })
    expect(adjustExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        id: UUID_1,
        amountCents: 25_000_00n,
        actorId: ACTOR.id,
      }),
    )

    await workflow.void(ACTOR, UUID_1, { voidReason: 'Batal' })
    expect(voidExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        id: UUID_1,
        voidReason: 'Batal',
        actorId: ACTOR.id,
      }),
    )

    expect(
      reflector.get<string[]>(PERMISSIONS_KEY, BillController.prototype.list),
    ).toEqual(['finance-bills.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        BillController.prototype.getById,
      ),
    ).toEqual(['finance-bills.read'])
    expect(
      reflector.get<string[]>(PERMISSIONS_KEY, BillController.prototype.issue),
    ).toEqual(['finance-bills.create'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        BillController.prototype.bulkSpp,
      ),
    ).toEqual(['finance-bills.create'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        BillWorkflowController.prototype.adjust,
      ),
    ).toEqual(['finance-bills.adjust'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        BillWorkflowController.prototype.void,
      ),
    ).toEqual(['finance-bills.void'])
  })

  it('rejects null on non-nullable optional DTO fields and parses boolean query params accurately', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    })

    const rejectCases: {
      metatype:
        | typeof IssueBillRequestDto
        | typeof BulkSppRequestDto
        | typeof AdjustBillRequestDto
        | typeof VoidBillRequestDto
      payload: Record<string, unknown>
    }[] = [
      {
        metatype: IssueBillRequestDto,
        payload: {
          payerKind: 'STUDENT',
          payerUserId: UUID_2,
          academicYearId: UUID_3,
          issueDate: '2026-12-04',
          feeTypeId: null,
        },
      },
      {
        metatype: IssueBillRequestDto,
        payload: {
          payerKind: 'STUDENT',
          payerUserId: UUID_2,
          academicYearId: UUID_3,
          issueDate: '2026-12-04',
          feeTypeId: UUID_1,
          isOpeningBalance: null,
        },
      },
      {
        metatype: IssueBillRequestDto,
        payload: {
          payerKind: 'STUDENT',
          payerUserId: UUID_2,
          academicYearId: UUID_3,
          issueDate: '2026-12-04',
          feeTypeId: UUID_1,
          amount: null,
        },
      },
      {
        metatype: BulkSppRequestDto,
        payload: {
          feeTypeId: UUID_1,
          academicYearId: UUID_3,
          periodYear: 2026,
          periodMonth: 12,
          gradeId: null,
        },
      },
      {
        metatype: BulkSppRequestDto,
        payload: {
          feeTypeId: UUID_1,
          academicYearId: UUID_3,
          periodYear: 2026,
          periodMonth: 12,
          issueDate: null,
        },
      },
      {
        metatype: AdjustBillRequestDto,
        payload: {
          kind: 'WAIVER',
          itemId: UUID_1,
          amount: 1000,
          reason: 'Ok',
          adjustmentDate: null,
        },
      },
      {
        metatype: VoidBillRequestDto,
        payload: {
          voidReason: 'Batal',
          reversalDate: null,
        },
      },
    ]

    for (const c of rejectCases) {
      await expect(
        pipe.transform(c.payload, { type: 'body', metatype: c.metatype }),
      ).rejects.toThrow(BadRequestException)
    }

    const validNullable = await pipe.transform(
      {
        payerKind: 'APPLICANT',
        payerUserId: UUID_2,
        feePackageId: UUID_1,
        academicYearId: UUID_3,
        issueDate: '2026-12-04',
        dueDate: null,
        semesterId: null,
        note: null,
      },
      { type: 'body', metatype: IssueBillRequestDto },
    )
    expect(validNullable).toMatchObject({ dueDate: null, note: null })

    const query = await pipe.transform(
      { overdueOnly: 'false', isOpeningBalance: 'false' },
      { type: 'query', metatype: ListBillsQueryDto },
    )
    expect(query).toMatchObject({
      overdueOnly: false,
      isOpeningBalance: false,
    })
  })
})
