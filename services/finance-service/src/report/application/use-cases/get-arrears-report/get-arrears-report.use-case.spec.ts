import { ConfigService } from '@nestjs/config'
import type { IBillReadPort } from '../../../../bill/domain/repositories/bill-read.port.js'
import type { PayerDirectoryService } from '../../services/payer-directory.service.js'
import { GetArrearsReportUseCase } from './get-arrears-report.use-case.js'

describe('GetArrearsReportUseCase', () => {
  it('loads unpaid bills and batch-resolves payer directory without N+1 calls', async () => {
    const billReads = {
      findUnpaidBills: vi.fn().mockResolvedValue([
        {
          id: 'bill-1',
          billNumber: 'INV-202612-0001',
          payerUserId: 'u-1',
          payerKind: 'STUDENT',
          payerNameSnapshot: 'Snap',
          payerCodeSnapshot: '241001',
          admissionApplicationId: null,
          studentId: 's-1',
          academicYearId: 'ay-1',
          semesterId: null,
          periodYear: 2026,
          periodMonth: 12,
          issueDate: new Date('2026-12-01T00:00:00.000Z'),
          dueDate: new Date('2026-12-03T00:00:00.000Z'),
          isOpeningBalance: false,
          feePackageId: null,
          totalAmountCents: 150_000_00n,
          waivedAmountCents: 0n,
          writtenOffAmountCents: 0n,
          paidAmountCents: 0n,
          status: 'OPEN',
          maxInstallmentSemesters: null,
          note: null,
          voidReason: null,
          issueJournalEntryId: 'je-1',
          createdBy: 'actor',
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
          updatedAt: new Date('2026-12-01T00:00:00.000Z'),
          items: [
            {
              id: 'item-1',
              billId: 'bill-1',
              payerUserId: 'u-1',
              feeTypeId: 'ft-1',
              fundId: 'f-1',
              categoryId: 'c-1',
              receivableCoaId: 'coa-1',
              revenueCoaId: 'coa-2',
              description: 'SPP',
              periodYear: 2026,
              periodMonth: 12,
              amountCents: 150_000_00n,
              waivedAmountCents: 0n,
              writtenOffAmountCents: 0n,
              paidAmountCents: 0n,
              isVoided: false,
              createdAt: new Date('2026-12-01T00:00:00.000Z'),
              updatedAt: new Date('2026-12-01T00:00:00.000Z'),
            },
          ],
          adjustments: [],
        },
      ]),
    } as unknown as IBillReadPort

    const resolveDirectory = vi.fn().mockResolvedValue(
      new Map([
        [
          'u-1',
          {
            userId: 'u-1',
            payerKind: 'STUDENT',
            name: 'Santri Pertama',
            nis: '241001',
            registrationNumber: null,
            payerCode: '241001',
            gradeName: 'Kelas 7',
            waveName: null,
            studentId: 's-1',
            admissionApplicationId: null,
            studentStatus: 'ACTIVE',
          },
        ],
      ]),
    )

    const directory = {
      resolveForBills: resolveDirectory,
    } as unknown as PayerDirectoryService

    const useCase = new GetArrearsReportUseCase(
      billReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const result = await useCase.execute({
      asOfDate: new Date('2026-12-04T00:00:00.000Z'),
    })

    expect(resolveDirectory).toHaveBeenCalledTimes(1)
    expect(result.totals.overdueAmountCents).toBe(150_000_00n)
    expect(result.items[0]?.gradeName).toBe('Kelas 7')
    expect(result.items[0]?.studentStatus).toBe('ACTIVE')
  })

  it('filters arrears by studentStatus=GRADUATED for alumni receivables view', async () => {
    const baseBill = {
      billNumber: 'INV-202612-0001',
      payerKind: 'STUDENT' as const,
      payerNameSnapshot: 'Snap',
      payerCodeSnapshot: '241001',
      admissionApplicationId: null,
      academicYearId: 'ay-1',
      semesterId: null,
      periodYear: 2026,
      periodMonth: 12,
      issueDate: new Date('2026-12-01T00:00:00.000Z'),
      dueDate: new Date('2026-12-03T00:00:00.000Z'),
      isOpeningBalance: false,
      feePackageId: null,
      totalAmountCents: 150_000_00n,
      waivedAmountCents: 0n,
      writtenOffAmountCents: 0n,
      paidAmountCents: 0n,
      status: 'OPEN' as const,
      maxInstallmentSemesters: null,
      note: null,
      voidReason: null,
      issueJournalEntryId: 'je-1',
      createdBy: 'actor',
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      items: [],
      adjustments: [],
    }
    const billReads = {
      findUnpaidBills: vi.fn().mockResolvedValue([
        {
          ...baseBill,
          id: 'bill-active',
          payerUserId: 'u-active',
          studentId: 's-1',
        },
        {
          ...baseBill,
          id: 'bill-alumni',
          payerUserId: 'u-alumni',
          studentId: 's-2',
          totalAmountCents: 300_000_00n,
        },
      ]),
    } as unknown as IBillReadPort

    const directory = {
      resolveForBills: vi.fn().mockResolvedValue(
        new Map([
          [
            'u-active',
            {
              userId: 'u-active',
              payerKind: 'STUDENT',
              name: 'Santri Aktif',
              nis: '241001',
              registrationNumber: null,
              payerCode: '241001',
              gradeName: 'Kelas 7',
              waveName: null,
              studentId: 's-1',
              admissionApplicationId: null,
              studentStatus: 'ACTIVE',
            },
          ],
          [
            'u-alumni',
            {
              userId: 'u-alumni',
              payerKind: 'STUDENT',
              name: 'Alumni 2025',
              nis: '240099',
              registrationNumber: null,
              payerCode: '240099',
              gradeName: 'Kelas 9',
              waveName: null,
              studentId: 's-2',
              admissionApplicationId: null,
              studentStatus: 'GRADUATED',
            },
          ],
        ]),
      ),
    } as unknown as PayerDirectoryService

    const useCase = new GetArrearsReportUseCase(
      billReads,
      directory,
      new ConfigService({ SCHOOL_TIME_ZONE: 'Asia/Jakarta' }),
    )

    const result = await useCase.execute({
      asOfDate: new Date('2026-12-04T00:00:00.000Z'),
      studentStatus: 'GRADUATED',
    })

    expect(result.items).toHaveLength(1)
    expect(result.items[0]?.payerUserId).toBe('u-alumni')
    expect(result.items[0]?.studentStatus).toBe('GRADUATED')
    expect(result.totals.totalRemainingCents).toBe(300_000_00n)
  })
})
