import type ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import { formatWibDate } from '../../../shared/domain/date.policy.js'
import type {
  CashbookReport,
  CashFlowReport,
  FundCashbookReport,
} from '../../domain/entities/report.entity.js'
import {
  appendLetterhead,
  formatMoneyCells,
  moneyValue,
  styleHeaderRow,
  styleTotalRow,
} from '../../../core/excel/excel-format.helper.js'

export function writeCashbookSheet(
  workbook: ExcelJS.Workbook,
  report: CashbookReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Buku Kas Umum')
  sheet.columns = [
    { width: 14 },
    { width: 18 },
    { width: 22 },
    { width: 16 },
    { width: 34 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
  ]
  const period = `Periode: ${formatWibDate(report.fromDate)} s.d. ${formatWibDate(report.toDate)}`
  appendLetterhead(sheet, profile, 'BUKU KAS UMUM (BKU)', period, 8)

  styleHeaderRow(
    sheet.addRow([
      'Tanggal',
      'No. Dokumen',
      'Akun Kas',
      'Pos / Dana',
      'Uraian',
      'Debit (Rp)',
      'Kredit (Rp)',
      'Saldo (Rp)',
    ]),
  )

  const openingRow = sheet.addRow([
    '',
    '',
    '',
    '',
    'Saldo Awal Periode',
    0,
    0,
    moneyValue(report.openingBalanceCents),
  ])
  styleTotalRow(openingRow, [6, 7, 8])

  for (const entry of report.entries) {
    const row = sheet.addRow([
      formatWibDate(entry.entryDate),
      entry.entryNumber,
      entry.cashAccountName,
      entry.fundName ?? '-',
      entry.description,
      moneyValue(entry.debitCents),
      moneyValue(entry.creditCents),
      moneyValue(entry.runningBalanceCents),
    ])
    formatMoneyCells(row, [6, 7, 8])
  }

  styleTotalRow(
    sheet.addRow([
      '',
      '',
      '',
      '',
      'Saldo Akhir Periode',
      moneyValue(report.totalDebitCents),
      moneyValue(report.totalCreditCents),
      moneyValue(report.endingBalanceCents),
    ]),
    [6, 7, 8],
  )
}

export function writeFundCashbookSheet(
  workbook: ExcelJS.Workbook,
  report: FundCashbookReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Buku Kas Per Pos')
  sheet.columns = [
    { width: 16 },
    { width: 28 },
    { width: 14 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ]
  const title = report.fund
    ? `BUKU KAS POS ${report.fund.name.toUpperCase()}`
    : 'BUKU KAS PER POS / DANA'
  const period = `Periode: ${formatWibDate(report.fromDate)} s.d. ${formatWibDate(report.toDate)}`
  appendLetterhead(sheet, profile, title, period, 6)

  styleHeaderRow(
    sheet.addRow([
      'Kode Kategori',
      'Nama Kategori',
      'Arah',
      'Debit (Rp)',
      'Kredit (Rp)',
      'Netto (Rp)',
    ]),
  )

  styleTotalRow(
    sheet.addRow([
      '',
      'Saldo Awal Pos',
      '',
      0,
      0,
      moneyValue(report.openingBalanceCents),
    ]),
    [4, 5, 6],
  )

  for (const item of report.categoryBreakdown) {
    const row = sheet.addRow([
      item.categoryCode ?? '-',
      item.categoryName,
      item.direction ?? 'TRANSFER',
      moneyValue(item.debitCents),
      moneyValue(item.creditCents),
      moneyValue(item.netCents),
    ])
    formatMoneyCells(row, [4, 5, 6])
  }

  styleTotalRow(
    sheet.addRow([
      '',
      'Saldo Akhir Pos',
      '',
      moneyValue(report.totalDebitCents),
      moneyValue(report.totalCreditCents),
      moneyValue(report.endingBalanceCents),
    ]),
    [4, 5, 6],
  )
}

export function writeCashFlowSheet(
  workbook: ExcelJS.Workbook,
  report: CashFlowReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Laporan Arus Kas')
  sheet.columns = [{ width: 20 }, { width: 42 }, { width: 20 }]
  const period = `Periode: ${formatWibDate(report.fromDate)} s.d. ${formatWibDate(report.toDate)}`
  appendLetterhead(sheet, profile, 'LAPORAN ARUS KAS', period, 3)

  styleHeaderRow(sheet.addRow(['Kode', 'Uraian Arus Kas', 'Jumlah (Rp)']))

  const pushSection = (
    heading: string,
    items: readonly { code: string; label: string; amountCents: bigint }[],
    subtotalLabel: string,
    subtotalCents: bigint,
  ) => {
    const hRow = sheet.addRow(['', heading, ''])
    hRow.font = { bold: true }
    for (const item of items) {
      const r = sheet.addRow([
        item.code,
        item.label,
        moneyValue(item.amountCents),
      ])
      formatMoneyCells(r, [3])
    }
    styleTotalRow(
      sheet.addRow(['', subtotalLabel, moneyValue(subtotalCents)]),
      [3],
    )
  }

  pushSection(
    'AKTIVITAS OPERASIONAL',
    report.operatingItems,
    'Arus Kas Bersih Aktivitas Operasional',
    report.netOperatingCents,
  )
  pushSection(
    'AKTIVITAS INVESTASI',
    report.investingItems,
    'Arus Kas Bersih Aktivitas Investasi',
    report.netInvestingCents,
  )
  pushSection(
    'AKTIVITAS PENDANAAN / TABUNGAN SANTRI',
    report.financingItems,
    'Arus Kas Bersih Aktivitas Pendanaan',
    report.netFinancingCents,
  )
  if (report.adjustmentItems.length > 0) {
    pushSection(
      'SALDO AWAL & PENYESUAIAN KAS PERIODE',
      report.adjustmentItems,
      'Total Penyesuaian Kas Periode',
      report.netAdjustmentsCents,
    )
  }

  sheet.addRow([])
  formatMoneyCells(
    sheet.addRow([
      '',
      'Kenaikan / (Penurunan) Kas Bersih',
      moneyValue(report.netCashChangeCents),
    ]),
    [3],
  )
  formatMoneyCells(
    sheet.addRow([
      '',
      'Saldo Kas Awal Periode',
      moneyValue(report.openingCashCents),
    ]),
    [3],
  )
  styleTotalRow(
    sheet.addRow([
      '',
      'Saldo Kas Akhir Periode',
      moneyValue(report.endingCashCents),
    ]),
    [3],
  )
}
