import {
  unwrap,
  unwrapBlob,
} from '@mts241alikhlash/web-shared/utils/service-client'
import { financeClient, identityClient } from '@/shared/api/clients'
import type {
  ActivityQuery,
  BalanceSheetQuery,
  CashbookQuery,
  CashFlowQuery,
  ExportReportQuery,
  FundCashbookQuery,
  GeneralLedgerQuery,
  ReportType,
  TrialBalanceQuery,
} from '../../shared/types'

export const reportsApi = {
  getCashbook: (query?: CashbookQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/cashbook', { params: { query } }),
    ),

  getFundCashbook: (query?: FundCashbookQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/fund-cashbook', {
        params: { query },
      }),
    ),

  getGeneralLedger: (query?: GeneralLedgerQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/general-ledger', {
        params: { query },
      }),
    ),

  getTrialBalance: (query?: TrialBalanceQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/trial-balance', {
        params: { query },
      }),
    ),

  getActivity: (query?: ActivityQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/activity', { params: { query } }),
    ),

  getBalanceSheet: (query?: BalanceSheetQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/balance-sheet', {
        params: { query },
      }),
    ),

  getCashFlow: (query?: CashFlowQuery) =>
    unwrap(
      financeClient.GET('/finance-reports/cash-flow', { params: { query } }),
    ),

  exportReport: (reportType: ReportType, query?: ExportReportQuery) =>
    unwrapBlob(
      financeClient.GET('/finance-reports/{reportType}/export', {
        params: {
          path: { reportType },
          query: { format: 'xlsx', ...query },
        },
        parseAs: 'blob',
      }),
    ),

  getLetterhead: () => unwrap(identityClient.GET('/school-units/letterhead')),

  listAcademicYears: () =>
    unwrap(financeClient.GET('/finance-references/academic-years')),

  listSemesters: () =>
    unwrap(financeClient.GET('/finance-references/semesters')),
}
