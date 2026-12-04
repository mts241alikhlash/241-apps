import {
  buildCashbookReport,
  buildFundCashbookReport,
  buildGeneralLedgerReport,
} from './cashbook-running-balance.policy.js'

const FROM = new Date('2026-12-01T00:00:00.000Z')
const TO = new Date('2026-12-31T00:00:00.000Z')

describe('cashbook-running-balance.policy', () => {
  it('computes chronological running balance for BKU cashbook', () => {
    const report = buildCashbookReport({
      fromDate: FROM,
      toDate: TO,
      cashAccountId: null,
      fundId: null,
      openingBalanceCents: 1_000_000_00n,
      lines: [
        {
          journalEntryId: 'je-1',
          entryNumber: 'KM-202612-0001',
          entryDate: new Date('2026-12-02T00:00:00.000Z'),
          sourceType: 'CASH_INFLOW',
          status: 'POSTED',
          description: 'SPP Desember',
          memo: 'Santri A',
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
          debitCents: 300_000_00n,
          creditCents: 0n,
        },
        {
          journalEntryId: 'je-2',
          entryNumber: 'KK-202612-0001',
          entryDate: new Date('2026-12-03T00:00:00.000Z'),
          sourceType: 'CASH_OUTFLOW',
          status: 'POSTED',
          description: 'Transport',
          memo: 'Dinas',
          cashAccountId: 'ca-1',
          cashAccountCode: 'KAS_TUNAI',
          cashAccountName: 'Kas Tunai',
          fundId: 'f-1',
          fundCode: 'SPP',
          fundName: 'SPP',
          categoryId: 'cat-2',
          categoryCode: 'TRANSPORT',
          categoryName: 'Transport Perjalanan',
          categoryDirection: 'OUTFLOW',
          categoryScope: 'EXTERNAL',
          debitCents: 0n,
          creditCents: 120_000_00n,
        },
      ],
    })

    expect(report.entries.map((e) => e.runningBalanceCents)).toEqual([
      1_300_000_00n,
      1_180_000_00n,
    ])
    expect(report.totalDebitCents).toBe(300_000_00n)
    expect(report.totalCreditCents).toBe(120_000_00n)
    expect(report.endingBalanceCents).toBe(1_180_000_00n)
  })

  it('breaks down fund cashbook by categoryId and keeps uncategorized transfers', () => {
    const report = buildFundCashbookReport({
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
      lines: [
        {
          journalEntryId: 'je-1',
          entryNumber: 'KM-202612-0001',
          entryDate: new Date('2026-12-02T00:00:00.000Z'),
          sourceType: 'CASH_INFLOW',
          status: 'POSTED',
          description: 'Uang SPP',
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
          debitCents: 200_000_00n,
          creditCents: 0n,
        },
        {
          journalEntryId: 'je-2',
          entryNumber: 'KT-202612-0001',
          entryDate: new Date('2026-12-04T00:00:00.000Z'),
          sourceType: 'FUND_TRANSFER',
          status: 'POSTED',
          description: 'Subsidi Ujian',
          memo: null,
          cashAccountId: 'ca-1',
          cashAccountCode: 'KAS_TUNAI',
          cashAccountName: 'Kas Tunai',
          fundId: 'f-1',
          fundCode: 'SPP',
          fundName: 'SPP',
          categoryId: null,
          categoryCode: null,
          categoryName: null,
          categoryDirection: null,
          categoryScope: null,
          debitCents: 0n,
          creditCents: 100_000_00n,
        },
      ],
    })

    expect(report.categoryBreakdown).toHaveLength(2)
    expect(report.endingBalanceCents).toBe(600_000_00n)
    const sumCategoryNets = report.categoryBreakdown.reduce(
      (sum, row) => sum + row.netCents,
      0n,
    )
    expect(report.openingBalanceCents + sumCategoryNets).toBe(
      report.endingBalanceCents,
    )
  })

  it('respects COA normalBalance DEBIT vs CREDIT in General Ledger', () => {
    const report = buildGeneralLedgerReport({
      fromDate: FROM,
      toDate: TO,
      accountId: null,
      fundId: null,
      accounts: [
        {
          accountId: 'a-4101',
          accountCode: '4101',
          accountName: 'Pendapatan SPP',
          accountType: 'REVENUE',
          normalBalance: 'CREDIT',
          openingDebitCents: 0n,
          openingCreditCents: 100_000_00n,
          lines: [
            {
              journalEntryId: 'je-1',
              entryNumber: 'KM-202612-0001',
              entryDate: new Date('2026-12-02T00:00:00.000Z'),
              sourceType: 'CASH_INFLOW',
              status: 'POSTED',
              description: 'SPP',
              memo: null,
              fundId: 'f-1',
              fundCode: 'SPP',
              fundName: 'SPP',
              debitCents: 0n,
              creditCents: 250_000_00n,
            },
          ],
        },
      ],
    })

    expect(report.accounts[0].openingBalanceCents).toBe(100_000_00n)
    expect(report.accounts[0].entries[0].runningBalanceCents).toBe(350_000_00n)
    expect(report.accounts[0].endingBalanceCents).toBe(350_000_00n)
  })
})
