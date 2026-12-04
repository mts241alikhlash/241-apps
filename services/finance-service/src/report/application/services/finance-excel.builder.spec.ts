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
})
