import type ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import { formatWibDate } from '../../../shared/domain/date.policy.js'
import type {
  GeneralLedgerReport,
  TrialBalanceReport,
} from '../../domain/entities/report.entity.js'
import {
  appendLetterhead,
  formatMoneyCells,
  moneyValue,
  styleHeaderRow,
  styleTotalRow,
} from '../../../core/excel/excel-format.helper.js'

export function writeGeneralLedgerSheet(
  workbook: ExcelJS.Workbook,
  report: GeneralLedgerReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Buku Besar')
  sheet.columns = [
    { width: 14 },
    { width: 18 },
    { width: 14 },
    { width: 36 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
  ]
  const period = `Periode: ${formatWibDate(report.fromDate)} s.d. ${formatWibDate(report.toDate)}`
  appendLetterhead(sheet, profile, 'BUKU BESAR (GENERAL LEDGER)', period, 7)

  for (const account of report.accounts) {
    const titleRow = sheet.addRow([
      `${account.accountCode} - ${account.accountName} (${account.normalBalance})`,
    ])
    titleRow.font = { bold: true }
    styleHeaderRow(
      sheet.addRow([
        'Tanggal',
        'No. Jurnal',
        'Pos',
        'Uraian',
        'Debit (Rp)',
        'Kredit (Rp)',
        'Saldo (Rp)',
      ]),
    )
    formatMoneyCells(
      sheet.addRow([
        '',
        '',
        '',
        'Saldo Awal',
        0,
        0,
        moneyValue(account.openingBalanceCents),
      ]),
      [5, 6, 7],
    )
    for (const entry of account.entries) {
      formatMoneyCells(
        sheet.addRow([
          formatWibDate(entry.entryDate),
          entry.entryNumber,
          entry.fundName ?? '-',
          entry.description,
          moneyValue(entry.debitCents),
          moneyValue(entry.creditCents),
          moneyValue(entry.runningBalanceCents),
        ]),
        [5, 6, 7],
      )
    }
    styleTotalRow(
      sheet.addRow([
        '',
        '',
        '',
        `Saldo Akhir ${account.accountCode}`,
        moneyValue(account.totalDebitCents),
        moneyValue(account.totalCreditCents),
        moneyValue(account.endingBalanceCents),
      ]),
      [5, 6, 7],
    )
    sheet.addRow([])
  }
}

export function writeTrialBalanceSheet(
  workbook: ExcelJS.Workbook,
  report: TrialBalanceReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Neraca Saldo')
  sheet.columns = [
    { width: 12 },
    { width: 34 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ]
  const period = report.fromDate
    ? `Periode: ${formatWibDate(report.fromDate)} s.d. ${formatWibDate(report.asOfDate)}`
    : `Per Tanggal: ${formatWibDate(report.asOfDate)}`
  appendLetterhead(sheet, profile, 'NERACA SALDO (TRIAL BALANCE)', period, 8)

  styleHeaderRow(
    sheet.addRow([
      'Kode',
      'Nama Akun',
      'Awal Debit',
      'Awal Kredit',
      'Mutasi Debit',
      'Mutasi Kredit',
      'Akhir Debit',
      'Akhir Kredit',
    ]),
  )

  for (const row of report.rows) {
    formatMoneyCells(
      sheet.addRow([
        row.accountCode,
        row.accountName,
        moneyValue(row.openingDebitCents),
        moneyValue(row.openingCreditCents),
        moneyValue(row.periodDebitCents),
        moneyValue(row.periodCreditCents),
        moneyValue(row.endingDebitCents),
        moneyValue(row.endingCreditCents),
      ]),
      [3, 4, 5, 6, 7, 8],
    )
  }

  styleTotalRow(
    sheet.addRow([
      '',
      'TOTAL',
      moneyValue(report.totalOpeningDebitCents),
      moneyValue(report.totalOpeningCreditCents),
      moneyValue(report.totalPeriodDebitCents),
      moneyValue(report.totalPeriodCreditCents),
      moneyValue(report.totalDebitCents),
      moneyValue(report.totalCreditCents),
    ]),
    [3, 4, 5, 6, 7, 8],
  )
}
