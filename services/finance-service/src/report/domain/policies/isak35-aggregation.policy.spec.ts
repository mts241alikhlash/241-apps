import {
  buildActivityReport,
  buildBalanceSheetReport,
} from './isak35-statements.policy.js'
import {
  buildCashFlowReport,
  buildTrialBalanceReport,
} from './trial-balance-cash-flow.policy.js'

const FROM = new Date('2026-12-01T00:00:00.000Z')
const TO = new Date('2026-12-31T00:00:00.000Z')

describe('isak35-aggregation.policy', () => {
  it('computes balanced trial balance totals across opening, period, and ending columns', () => {
    const result = buildTrialBalanceReport({
      fromDate: FROM,
      asOfDate: TO,
      fundId: null,
      rows: [
        {
          accountId: 'a-1101',
          accountCode: '1101',
          accountName: 'Kas Tunai',
          accountType: 'ASSET',
          normalBalance: 'DEBIT',
          openingDebitCents: 1_000_000_00n,
          openingCreditCents: 0n,
          periodDebitCents: 500_000_00n,
          periodCreditCents: 200_000_00n,
        },
        {
          accountId: 'a-3101',
          accountCode: '3101',
          accountName: 'Aset Neto Tanpa Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          openingDebitCents: 0n,
          openingCreditCents: 1_000_000_00n,
          periodDebitCents: 0n,
          periodCreditCents: 0n,
        },
        {
          accountId: 'a-4101',
          accountCode: '4101',
          accountName: 'Pendapatan SPP',
          accountType: 'REVENUE',
          normalBalance: 'CREDIT',
          openingDebitCents: 0n,
          openingCreditCents: 0n,
          periodDebitCents: 0n,
          periodCreditCents: 500_000_00n,
        },
        {
          accountId: 'a-5104',
          accountCode: '5104',
          accountName: 'Beban Transport',
          accountType: 'EXPENSE',
          normalBalance: 'DEBIT',
          openingDebitCents: 0n,
          openingCreditCents: 0n,
          periodDebitCents: 200_000_00n,
          periodCreditCents: 0n,
        },
      ],
    })

    expect(result.totalDebitCents).toBe(result.totalCreditCents)
    expect(result.totalDebitCents).toBe(1_500_000_00n)
    expect(result.totalPeriodDebitCents).toBe(result.totalPeriodCreditCents)
    expect(result.isBalanced).toBe(true)
  })

  it('computes ISAK 35 Activity Statement with contra-revenue 4901 and cross-restriction reclassification', () => {
    const result = buildActivityReport({
      fromDate: FROM,
      toDate: TO,
      beginningNetAssets: {
        unrestrictedCents: 1_000_000_00n,
        restrictedCents: 500_000_00n,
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
          creditCents: 600_000_00n,
        },
        {
          accountId: 'a-4901',
          accountCode: '4901',
          accountName: 'Potongan & Keringanan Biaya Santri',
          accountType: 'REVENUE',
          normalBalance: 'DEBIT',
          restriction: 'UNRESTRICTED',
          effectiveSourceType: 'BILL_WAIVER',
          debitCents: 100_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'a-4104',
          accountCode: '4104',
          accountName: 'Penerimaan Infaq',
          accountType: 'REVENUE',
          normalBalance: 'CREDIT',
          restriction: 'RESTRICTED',
          effectiveSourceType: 'CASH_INFLOW',
          debitCents: 0n,
          creditCents: 300_000_00n,
        },
        {
          accountId: 'a-5104',
          accountCode: '5104',
          accountName: 'Beban Transport',
          accountType: 'EXPENSE',
          normalBalance: 'DEBIT',
          restriction: 'UNRESTRICTED',
          effectiveSourceType: 'CASH_OUTFLOW',
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'a-3101',
          accountCode: '3101',
          accountName: 'Aset Neto Tanpa Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          restriction: 'UNRESTRICTED',
          effectiveSourceType: 'FUND_TRANSFER',
          debitCents: 250_000_00n,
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
          creditCents: 250_000_00n,
        },
      ],
    })

    expect(result.netRevenue.unrestrictedCents).toBe(500_000_00n)
    expect(result.netRevenue.restrictedCents).toBe(300_000_00n)
    expect(result.surplusDeficit.unrestrictedCents).toBe(300_000_00n)
    expect(result.surplusDeficit.restrictedCents).toBe(300_000_00n)
    expect(result.surplusDeficit.totalCents).toBe(600_000_00n)
    expect(result.netAssetReclassification.unrestrictedCents).toBe(-250_000_00n)
    expect(result.netAssetReclassification.restrictedCents).toBe(250_000_00n)
    expect(result.netAssetReclassification.totalCents).toBe(0n)
    expect(result.endingNetAssets.unrestrictedCents).toBe(1_050_000_00n)
    expect(result.endingNetAssets.restrictedCents).toBe(1_050_000_00n)
    expect(result.endingNetAssets.totalCents).toBe(2_100_000_00n)
  })

  it('maintains Assets === Liabilities + NetAssets in every restriction column on Balance Sheet', () => {
    const sheet = buildBalanceSheetReport({
      asOfDate: TO,
      aggregates: [
        {
          accountId: 'a-1101',
          accountCode: '1101',
          accountName: 'Kas Tunai',
          accountType: 'ASSET',
          normalBalance: 'DEBIT',
          restriction: 'UNRESTRICTED',
          debitCents: 1_150_000_00n,
          creditCents: 200_000_00n,
        },
        {
          accountId: 'a-1101',
          accountCode: '1101',
          accountName: 'Kas Tunai',
          accountType: 'ASSET',
          normalBalance: 'DEBIT',
          restriction: 'RESTRICTED',
          debitCents: 1_050_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'a-2101',
          accountCode: '2101',
          accountName: 'Utang Tabungan Santri',
          accountType: 'LIABILITY',
          normalBalance: 'CREDIT',
          restriction: 'RESTRICTED',
          debitCents: 0n,
          creditCents: 100_000_00n,
        },
        {
          accountId: 'a-3101',
          accountCode: '3101',
          accountName: 'Aset Neto Tanpa Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          restriction: 'UNRESTRICTED',
          debitCents: 250_000_00n,
          creditCents: 1_000_000_00n,
        },
        {
          accountId: 'a-3201',
          accountCode: '3201',
          accountName: 'Aset Neto Dengan Pembatasan',
          accountType: 'NET_ASSET',
          normalBalance: 'CREDIT',
          restriction: 'RESTRICTED',
          debitCents: 0n,
          creditCents: 650_000_00n,
        },
        {
          accountId: 'a-4101',
          accountCode: '4101',
          accountName: 'Pendapatan SPP',
          accountType: 'REVENUE',
          normalBalance: 'CREDIT',
          restriction: 'UNRESTRICTED',
          debitCents: 0n,
          creditCents: 500_000_00n,
        },
        {
          accountId: 'a-4901',
          accountCode: '4901',
          accountName: 'Potongan',
          accountType: 'REVENUE',
          normalBalance: 'DEBIT',
          restriction: 'UNRESTRICTED',
          debitCents: 100_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'a-5104',
          accountCode: '5104',
          accountName: 'Beban Transport',
          accountType: 'EXPENSE',
          normalBalance: 'DEBIT',
          restriction: 'UNRESTRICTED',
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          accountId: 'a-4104',
          accountCode: '4104',
          accountName: 'Infaq',
          accountType: 'REVENUE',
          normalBalance: 'CREDIT',
          restriction: 'RESTRICTED',
          debitCents: 0n,
          creditCents: 300_000_00n,
        },
      ],
    })

    expect(sheet.totals.assets.unrestrictedCents).toBe(950_000_00n)
    expect(sheet.totals.netAssets.unrestrictedCents).toBe(950_000_00n)
    expect(sheet.totals.assets.restrictedCents).toBe(1_050_000_00n)
    expect(
      sheet.totals.liabilities.restrictedCents +
        sheet.totals.netAssets.restrictedCents,
    ).toBe(1_050_000_00n)
    expect(sheet.totals.assets.totalCents).toBe(
      sheet.totals.liabilitiesAndNetAssets.totalCents,
    )
    expect(sheet.isBalanced).toBe(true)
  })

  it('reconciles Cash Flow openingCash + netCashChange === endingCash', () => {
    const cf = buildCashFlowReport({
      fromDate: FROM,
      toDate: TO,
      fundId: null,
      openingCashCents: 500_000_00n,
      rows: [
        {
          effectiveSourceType: 'CASH_INFLOW',
          categoryId: 'c-1',
          categoryCode: 'UANG_SPP',
          categoryName: 'Uang SPP',
          netCents: 400_000_00n,
        },
        {
          effectiveSourceType: 'CASH_OUTFLOW',
          categoryId: 'c-2',
          categoryCode: 'TRANSPORT',
          categoryName: 'Transport',
          netCents: -150_000_00n,
        },
        {
          effectiveSourceType: 'SAVINGS_DEPOSIT',
          categoryId: null,
          categoryCode: null,
          categoryName: null,
          netCents: 100_000_00n,
        },
        {
          effectiveSourceType: 'OPENING_BALANCE',
          categoryId: null,
          categoryCode: null,
          categoryName: null,
          netCents: 250_000_00n,
        },
      ],
    })

    expect(cf.netOperatingCents).toBe(250_000_00n)
    expect(cf.netFinancingCents).toBe(100_000_00n)
    expect(cf.netAdjustmentsCents).toBe(250_000_00n)
    expect(cf.netCashChangeCents).toBe(600_000_00n)
    expect(cf.endingCashCents).toBe(1_100_000_00n)
    expect(cf.openingCashCents + cf.netCashChangeCents).toBe(cf.endingCashCents)
    expect(cf.isReconciled).toBe(true)
  })
})
