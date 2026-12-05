import {
  BadRequestException,
  StreamableFile,
  ValidationPipe,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import type { CreatePaymentUseCase } from '../../application/use-cases/create-payment/create-payment.use-case.js'
import type { DownloadPaymentProofUseCase } from '../../application/use-cases/download-payment-proof/download-payment-proof.use-case.js'
import type {
  GetPaymentReceiptUseCase,
  PaymentReceipt,
} from '../../application/use-cases/get-payment-receipt/get-payment-receipt.use-case.js'
import type { GetPaymentUseCase } from '../../application/use-cases/get-payment/get-payment.use-case.js'
import type { ListPaymentsUseCase } from '../../application/use-cases/list-payments/list-payments.use-case.js'
import type { UploadPaymentProofUseCase } from '../../application/use-cases/upload-payment-proof/upload-payment-proof.use-case.js'
import type { VoidPaymentUseCase } from '../../application/use-cases/void-payment/void-payment.use-case.js'
import type { StudentPaymentRecord } from '../../domain/entities/payment.entity.js'
import {
  CreatePaymentRequestDto,
  VoidPaymentRequestDto,
} from './dto/payment-request.dto.js'
import { PaymentProofController } from './payment-proof.controller.js'
import { PaymentWorkflowController } from './payment-workflow.controller.js'
import { PaymentController } from './payment.controller.js'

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
const UUID_4 = '55555555-5555-4555-8555-555555555555'

const SAMPLE_PAYMENT: StudentPaymentRecord = {
  id: UUID_1,
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: UUID_2,
  cashAccountId: UUID_3,
  paymentMethod: 'CASH',
  totalAmountCents: 150_000_00n,
  proofFileId: 'proof-1',
  proofFile: {
    id: 'proof-1',
    originalName: 'bukti.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 8,
    storageKey: 'finance/proofs/proof-1',
    uploadedBy: ACTOR.id,
    createdAt: NOW,
  },
  note: null,
  status: 'POSTED',
  voidReason: null,
  receivedBy: ACTOR.id,
  journalEntryId: 'j-1',
  createdAt: NOW,
  updatedAt: NOW,
  allocations: [
    {
      id: 'alloc-1',
      paymentId: UUID_1,
      billId: UUID_4,
      billItemId: 'item-1',
      amountCents: 150_000_00n,
      createdAt: NOW,
    },
  ],
}

const SAMPLE_RECEIPT: PaymentReceipt = {
  school: {
    name: 'MTs Persis 241 Al-Ikhlash',
    email: null,
    phone: null,
    nsm: null,
    npsn: null,
    address: null,
  },
  paymentId: UUID_1,
  receiptNumber: 'KWT-202612-0001',
  paymentDate: NOW,
  payerUserId: UUID_2,
  payerKind: 'STUDENT',
  payerName: 'Ahmad',
  payerCode: '241001',
  cashAccountId: UUID_3,
  cashAccountName: 'Kas Tunai',
  paymentMethod: 'CASH',
  totalAmountCents: 150_000_00n,
  remainingAmountCents: 50_000_00n,
  status: 'POSTED',
  note: null,
  voidReason: null,
  receivedBy: ACTOR.id,
  journalEntryId: 'j-1',
  createdAt: NOW,
  items: [
    {
      allocationId: 'alloc-1',
      billId: UUID_4,
      billNumber: 'INV-202612-0001',
      billItemId: 'item-1',
      description: 'SPP Bulanan',
      amountCents: 150_000_00n,
      billItemTotalAmountCents: 200_000_00n,
      billItemPaidAmountCents: 150_000_00n,
      billItemRemainingAmountCents: 50_000_00n,
    },
  ],
  bills: [
    {
      billId: UUID_4,
      billNumber: 'INV-202612-0001',
      totalAmountCents: 200_000_00n,
      waivedAmountCents: 0n,
      writtenOffAmountCents: 0n,
      paidAmountCents: 150_000_00n,
      remainingAmountCents: 50_000_00n,
      status: 'PARTIAL',
    },
  ],
}

describe('PaymentController, PaymentWorkflowController & PaymentProofController', () => {
  const reflector = new Reflector()

  it('enforces permissions, converts WIB dates & rupiah cents, maps receipt & proof headers', async () => {
    const config = new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' })
    const listExecute = vi.fn().mockResolvedValue({
      data: [SAMPLE_PAYMENT],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    })
    const getExecute = vi.fn().mockResolvedValue(SAMPLE_PAYMENT)
    const receiptExecute = vi.fn().mockResolvedValue(SAMPLE_RECEIPT)
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_PAYMENT)
    const voidExecute = vi.fn().mockResolvedValue(SAMPLE_PAYMENT)
    const uploadExecute = vi.fn().mockResolvedValue(SAMPLE_PAYMENT)
    const downloadExecute = vi.fn().mockResolvedValue({
      proofFile: SAMPLE_PAYMENT.proofFile,
      stream: Readable.from(['%PDF-1.7']),
      contentType: 'application/pdf',
      contentLength: 8,
    })

    const controller = new PaymentController(
      { execute: listExecute } as unknown as ListPaymentsUseCase,
      { execute: getExecute } as unknown as GetPaymentUseCase,
      { execute: receiptExecute } as unknown as GetPaymentReceiptUseCase,
      { execute: createExecute } as unknown as CreatePaymentUseCase,
      config,
    )
    const workflow = new PaymentWorkflowController(
      { execute: voidExecute } as unknown as VoidPaymentUseCase,
      config,
    )
    const proof = new PaymentProofController(
      { execute: uploadExecute } as unknown as UploadPaymentProofUseCase,
      { execute: downloadExecute } as unknown as DownloadPaymentProofUseCase,
    )

    const listed = await controller.list({ page: 1, limit: 10 })
    expect(listed.data[0]?.totalAmount).toBe(150000)

    const detail = await controller.getById(UUID_1)
    expect(detail.receiptNumber).toBe('KWT-202612-0001')

    const receipt = await controller.getReceipt(UUID_1)
    expect(receipt.remainingAmount).toBe(50000)
    expect(receipt.school.name).toBe('MTs Persis 241 Al-Ikhlash')

    await controller.create(ACTOR, {
      payerUserId: UUID_2,
      paymentDate: '2026-12-04T17:30:00.000Z',
      cashAccountId: UUID_3,
      paymentMethod: 'CASH',
      allocations: [{ billId: UUID_4, billItemId: UUID_1, amount: 150000 }],
    })
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentDate: new Date('2026-12-05T00:00:00.000Z'),
        allocations: [
          { billId: UUID_4, billItemId: UUID_1, amountCents: 150_000_00n },
        ],
        actorId: ACTOR.id,
      }),
    )

    await workflow.void(ACTOR, UUID_1, { voidReason: 'Salah' })
    expect(voidExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        id: UUID_1,
        voidReason: 'Salah',
        actorId: ACTOR.id,
      }),
    )

    await proof.uploadProof(ACTOR, UUID_1, {
      buffer: Buffer.from('%PDF-1.7'),
      size: 8,
      originalname: 'bukti.pdf',
    } as Express.Multer.File)
    const setHeaderSpy = vi.fn()
    const file = await proof.downloadProof(UUID_1, {
      set: setHeaderSpy,
    } as unknown as Response)
    expect(file).toBeInstanceOf(StreamableFile)
    expect(setHeaderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        'Content-Type': 'application/pdf',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        'Content-Disposition': expect.stringContaining('attachment;'),
      }),
    )

    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentController.prototype.list,
      ),
    ).toEqual(['finance-payments.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentController.prototype.getById,
      ),
    ).toEqual(['finance-payments.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentController.prototype.getReceipt,
      ),
    ).toEqual(['finance-payments.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentController.prototype.create,
      ),
    ).toEqual(['finance-payments.create'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentWorkflowController.prototype.void,
      ),
    ).toEqual(['finance-payments.void'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentProofController.prototype.downloadProof,
      ),
    ).toEqual(['finance-payments.read'])
    expect(
      reflector.get<string[]>(
        PERMISSIONS_KEY,
        PaymentProofController.prototype.uploadProof,
      ),
    ).toEqual(['finance-payments.create'])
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
        { voidReason: 'Batal', reversalDate: null },
        { type: 'body', metatype: VoidPaymentRequestDto },
      ),
    ).rejects.toThrow(BadRequestException)

    const valid = await pipe.transform(
      {
        payerUserId: UUID_2,
        paymentDate: '2026-12-04',
        cashAccountId: UUID_3,
        paymentMethod: 'CASH',
        allocations: [{ billId: UUID_4, billItemId: UUID_1, amount: 50000 }],
        note: null,
      },
      { type: 'body', metatype: CreatePaymentRequestDto },
    )
    expect(valid).toMatchObject({ note: null })
  })
})
