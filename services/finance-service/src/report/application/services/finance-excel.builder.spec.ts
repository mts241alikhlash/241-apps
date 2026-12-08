import ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import {
  buildCashbookReport,
  buildFundCashbookReport,
  buildGeneralLedgerReport,
} from '../../domain/policies/cashbook-running-balance.policy.js'
import {
  buildActivityReport,
  buildBalanceSheetReport,
} from '../../domain/policies/isak35-statements.policy.js'
import {
  buildCashFlowReport,
  buildTrialBalanceReport,
} from '../../domain/policies/trial-balance-cash-flow.policy.js'
import type {
  ArrearsReport,
  SavingsRecapReport,
} from '../../domain/entities/stage2-report.entity.js'
import { FinanceExcelBuilder } from './finance-excel.builder.js'

const PROFILE: SchoolProfile = {
  name: 'MTs Persis 241 Al-Ikhlash',
  email: 'info@mts241.sch.id',
  phone: '0262-123456',
  nsm: '121232050001',
  npsn: '20277777',
  address: 'Jl. Raya Garut No. 241',
}

const FROM = new Date('2026-12-01T00:00:00.000Z')
const TO = new Date('2026-12-31T00:00:00.000Z')

describe('FinanceExcelBuilder', () => {
  it('builds valid xlsx buffers with SchoolUnit letterhead for every report type', async () => {
    const builder = new FinanceExcelBuilder()
    const payloads = [
      {
        reportType: 'cashbook' as const,
        data: buildCashbookReport({
          fromDate: FROM,
          toDate: TO,
          cashAccountId: null,
          fundId: null,
          openingBalanceCents: 1_000_000_00n,
          lines: [],
        }),
      },
      {
        reportType: 'fund-cashbook' as const,
        data: buildFundCashbookReport({
          fromDate: FROM,
          toDate: TO,
          fund: {
            id: 'f-1',
            code: 'SPP',
            name: 'SPP & Operasional',
            restriction: 'UNRESTRICTED',
            kind: 'OPERATIONAL',
          },
          openingBalanceCents: 500_000_00n,
          lines: [],
        }),
      },
      {
        reportType: 'general-ledger' as const,
        data: buildGeneralLedgerReport({
          fromDate: FROM,
          toDate: TO,
          accountId: null,
          fundId: null,
          accounts: [
            {
              accountId: 'a-1101',
              accountCode: '1101',
              accountName: 'Kas Tunai',
              accountType: 'ASSET',
              normalBalance: 'DEBIT',
              openingDebitCents: 100_000_00n,
              openingCreditCents: 0n,
              lines: [],
            },
          ],
        }),
      },
      {
        reportType: 'trial-balance' as const,
        data: buildTrialBalanceReport({
          fromDate: FROM,
          asOfDate: TO,
          fundId: null,
          rows: [],
        }),
      },
      {
        reportType: 'activity' as const,
        data: buildActivityReport({
          fromDate: FROM,
          toDate: TO,
          beginningNetAssets: { unrestrictedCents: 0n, restrictedCents: 0n },
          aggregates: [],
        }),
      },
      {
        reportType: 'balance-sheet' as const,
        data: buildBalanceSheetReport({
          asOfDate: TO,
          aggregates: [
            {
              accountId: 'a-1101',
              accountCode: '1101',
              accountName: 'Kas Tunai Bendahara',
              accountType: 'ASSET',
              normalBalance: 'DEBIT',
              restriction: 'UNRESTRICTED',
              debitCents: 1_000_000_00n,
              creditCents: 0n,
            },
            {
              accountId: 'a-3101',
              accountCode: '3101',
              accountName: 'Aset Neto Tanpa Pembatasan',
              accountType: 'NET_ASSET',
              normalBalance: 'CREDIT',
              restriction: 'UNRESTRICTED',
              debitCents: 0n,
              creditCents: 1_000_000_00n,
            },
          ],
        }),
      },
      {
        reportType: 'cash-flow' as const,
        data: buildCashFlowReport({
          fromDate: FROM,
          toDate: TO,
          fundId: null,
          openingCashCents: 0n,
          rows: [],
        }),
      },
    ]

    for (const payload of payloads) {
      const buffer = await builder.build(payload, PROFILE)
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer)
      const sheet = workbook.worksheets[0]
      expect(sheet).toBeDefined()
      expect(sheet.getCell(1, 1).text).toContain('MTs Persis 241 Al-Ikhlash')
      expect(sheet.getCell(2, 1).text).toContain('20277777')
    }
  })

  it('foots Activity netAssetOtherChanges and Fund Cashbook Saldo Awal Pos to printed totals', async () => {
    const builder = new FinanceExcelBuilder()

    const activity = buildActivityReport({
      fromDate: FROM,
      toDate: TO,
      beginningNetAssets: {
        unrestrictedCents: 100_000_00n,
        restrictedCents: 0n,
      },
      aggregates: [
        {
          accountId: 'a-4101',
          accountCode: '4101',
          accountName: 'Pendapatan SPP',
          accountType: 'REVENUE',
          normalBalance: 'CREDIT',
          restriction: 'UNRESTRICTED',
          effectiveSourceType: 'CASH_INFLOW',
          debitCents: 0n,
          creditCents: 500_000_00n,
        },
        {
          accountId: 'a-3101',
          accountCode: '3101',
          accountName: 'Aset Neto Tanpa Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          restriction: 'UNRESTRICTED',
          effectiveSourceType: 'OPENING_BALANCE',
          debitCents: 0n,
          creditCents: 1_000_000_00n,
        },
        {
          accountId: 'a-3101',
          accountCode: '3101',
          accountName: 'Aset Neto Tanpa Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          restriction: 'UNRESTRICTED',
          effectiveSourceType: 'FUND_TRANSFER',
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'a-3201',
          accountCode: '3201',
          accountName: 'Aset Neto Dengan Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          restriction: 'RESTRICTED',
          effectiveSourceType: 'FUND_TRANSFER',
          debitCents: 0n,
          creditCents: 200_000_00n,
        },
      ],
    })

    const activityBuf = await builder.build(
      { reportType: 'activity', data: activity },
      PROFILE,
    )
    const actWb = new ExcelJS.Workbook()
    await actWb.xlsx.load(activityBuf as unknown as ExcelJS.Buffer)
    const actSheet = actWb.worksheets[0]
    const actRows = new Map<string, [number, number, number]>()
    actSheet.eachRow((row) => {
      const label = row.getCell(2).text
      if (label) {
        actRows.set(label, [
          Number(row.getCell(3).value ?? 0),
          Number(row.getCell(4).value ?? 0),
          Number(row.getCell(5).value ?? 0),
        ])
      }
    })
    const surplus = actRows.get('SURPLUS / (DEFISIT)')!
    const reclass = actRows.get('Reklasifikasi Antar Pembatasan')!
    const other = actRows.get(
      'Perubahan Aset Neto Lainnya (Saldo Awal / Penyesuaian)',
    )!
    const change = actRows.get('Kenaikan / (Penurunan) Aset Neto')!
    expect(other).toEqual([1_000_000, 0, 1_000_000])
    expect(surplus[0] + reclass[0] + other[0]).toBe(change[0])
    expect(surplus[1] + reclass[1] + other[1]).toBe(change[1])
    expect(surplus[2] + reclass[2] + other[2]).toBe(change[2])

    const fundCashbook = buildFundCashbookReport({
      fromDate: FROM,
      toDate: TO,
      fund: {
        id: 'f-1',
        code: 'SPP',
        name: 'SPP & Operasional',
        restriction: 'UNRESTRICTED',
        kind: 'OPERATIONAL',
      },
      openingBalanceCents: 2_000_000_00n,
      lines: [
        {
          journalEntryId: 'je-1',
          entryNumber: 'KM-202612-0001',
          entryDate: new Date('2026-12-02T00:00:00.000Z'),
          sourceType: 'CASH_INFLOW',
          status: 'POSTED',
          description: 'SPP Desember',
          memo: null,
          cashAccountId: 'ca-1',
          cashAccountCode: 'KAS_TUNAI',
          cashAccountName: 'Kas Tunai',
          fundId: 'f-1',
          fundCode: 'SPP',
          fundName: 'SPP',
          categoryId: 'cat-1',
          categoryCode: 'UANG_SPP',
          categoryName: 'Uang SPP',
          categoryDirection: 'INFLOW',
          categoryScope: 'GENERAL',
          debitCents: 500_000_00n,
          creditCents: 0n,
        },
        {
          journalEntryId: 'je-2',
          entryNumber: 'KK-202612-0001',
          entryDate: new Date('2026-12-04T00:00:00.000Z'),
          sourceType: 'CASH_OUTFLOW',
          status: 'POSTED',
          description: 'Transport',
          memo: null,
          cashAccountId: 'ca-1',
          cashAccountCode: 'KAS_TUNAI',
          cashAccountName: 'Kas Tunai',
          fundId: 'f-1',
          fundCode: 'SPP',
          fundName: 'SPP',
          categoryId: 'cat-2',
          categoryCode: 'TRANSPORT',
          categoryName: 'Transport',
          categoryDirection: 'OUTFLOW',
          categoryScope: 'EXTERNAL',
          debitCents: 0n,
          creditCents: 150_000_00n,
        },
      ],
    })

    const fcBuf = await builder.build(
      { reportType: 'fund-cashbook', data: fundCashbook },
      PROFILE,
    )
    const fcWb = new ExcelJS.Workbook()
    await fcWb.xlsx.load(fcBuf as unknown as ExcelJS.Buffer)
    const fcSheet = fcWb.worksheets[0]
    const fcRows = new Map<string, number>()
    fcSheet.eachRow((row) => {
      const label = row.getCell(2).text
      if (label) {
        fcRows.set(label, Number(row.getCell(6).value ?? 0))
      }
    })
    expect(fcRows.get('Saldo Awal Pos')).toBe(2_000_000)
    expect(fcRows.get('Uang SPP')).toBe(500_000)
    expect(fcRows.get('Transport')).toBe(-150_000)
    expect(fcRows.get('Saldo Akhir Pos')).toBe(2_350_000)
    expect(
      fcRows.get('Saldo Awal Pos')! +
        fcRows.get('Uang SPP')! +
        fcRows.get('Transport')!,
    ).toBe(fcRows.get('Saldo Akhir Pos'))
  })

  it('foots Arrears and Savings Recap sheets with SchoolUnit letterhead and matching totals', async () => {
    const builder = new FinanceExcelBuilder()

    const arrearsData: ArrearsReport = {
      asOfDate: TO,
      items: [
        {
          payerUserId: 'u-1',
          payerKind: 'APPLICANT',
          payerName: 'Calon Santri',
          nis: null,
          registrationNumber: 'PPDB-01',
          payerCode: 'PPDB-01',
          gradeName: null,
          waveName: 'Gelombang 1',
          studentStatus: null,
          openBillCount: 1,
          runningInstallmentRemainingCents: 1_200_000_00n,
          overdueAmountCents: 0n,
          totalRemainingCents: 1_200_000_00n,
        },
        {
          payerUserId: 'u-2',
          payerKind: 'STUDENT',
          payerName: 'Santri Aktif',
          nis: '241001',
          registrationNumber: null,
          payerCode: '241001',
          gradeName: 'Kelas 7',
          waveName: null,
          studentStatus: 'ACTIVE',
          openBillCount: 1,
          runningInstallmentRemainingCents: 0n,
          overdueAmountCents: 150_000_00n,
          totalRemainingCents: 150_000_00n,
        },
      ],
      totals: {
        payerCount: 2,
        openBillCount: 2,
        runningInstallmentRemainingCents: 1_200_000_00n,
        overdueAmountCents: 150_000_00n,
        totalRemainingCents: 1_350_000_00n,
      },
    }

    const arrearsBuf = await builder.build(
      { reportType: 'arrears', data: arrearsData },
      PROFILE,
    )
    const arrearsWb = new ExcelJS.Workbook()
    await arrearsWb.xlsx.load(arrearsBuf as unknown as ExcelJS.Buffer)
    const arrearsSheet = arrearsWb.worksheets[0]
    expect(arrearsSheet.getCell(1, 1).text).toContain(
      'MTs Persis 241 Al-Ikhlash',
    )
    const arrearsTotalRow = arrearsSheet.lastRow!
    expect(Number(arrearsTotalRow.getCell(7).value)).toBe(1_200_000)
    expect(Number(arrearsTotalRow.getCell(8).value)).toBe(150_000)
    expect(Number(arrearsTotalRow.getCell(9).value)).toBe(1_350_000)

    const savingsData: SavingsRecapReport = {
      asOfDate: TO,
      items: [
        {
          accountId: 'sa-1',
          userId: 'u-2',
          studentId: 's-2',
          studentName: 'Santri Aktif',
          nis: '241001',
          gradeName: 'Kelas 7',
          isActive: true,
          totalDepositsCents: 300_000_00n,
          totalWithdrawalsCents: 120_000_00n,
          currentBalanceCents: 180_000_00n,
        },
      ],
      totals: {
        accountCount: 1,
        totalDepositsCents: 300_000_00n,
        totalWithdrawalsCents: 120_000_00n,
        totalSavingsLiabilityCents: 180_000_00n,
      },
    }

    const savingsBuf = await builder.build(
      { reportType: 'savings-recap', data: savingsData },
      PROFILE,
    )
    const savingsWb = new ExcelJS.Workbook()
    await savingsWb.xlsx.load(savingsBuf as unknown as ExcelJS.Buffer)
    const savingsSheet = savingsWb.worksheets[0]
    expect(savingsSheet.getCell(1, 1).text).toContain(
      'MTs Persis 241 Al-Ikhlash',
    )
    const savingsTotalRow = savingsSheet.lastRow!
    expect(Number(savingsTotalRow.getCell(5).value)).toBe(300_000)
    expect(Number(savingsTotalRow.getCell(6).value)).toBe(120_000)
    expect(Number(savingsTotalRow.getCell(7).value)).toBe(180_000)
  })
})
