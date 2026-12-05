import type ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import { formatWibDate } from '../../../shared/domain/date.policy.js'
import type {
  ActivityReport,
  BalanceSheetReport,
  TriColumnCents,
} from '../../domain/entities/report.entity.js'
import {
  appendLetterhead,
  formatMoneyCells,
  moneyValue,
  styleHeaderRow,
  styleTotalRow,
} from '../../../core/excel/excel-format.helper.js'

function addTriRow(
  sheet: ExcelJS.Worksheet,
  code: string,
  name: string,
  tri: TriColumnCents,
  isTotal = false,
): void {
  const row = sheet.addRow([
    code,
    name,
    moneyValue(tri.unrestrictedCents),
    moneyValue(tri.restrictedCents),
    moneyValue(tri.totalCents),
  ])
  if (isTotal) {
    styleTotalRow(row, [3, 4, 5])
  } else {
    formatMoneyCells(row, [3, 4, 5])
  }
}

export function writeActivitySheet(
  workbook: ExcelJS.Workbook,
  report: ActivityReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Laporan Aktivitas')
  sheet.columns = [
    { width: 12 },
    { width: 38 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ]
  const period = `Periode: ${formatWibDate(report.fromDate)} s.d. ${formatWibDate(report.toDate)}`
  appendLetterhead(sheet, profile, 'LAPORAN AKTIVITAS (ISAK 35)', period, 5)

  styleHeaderRow(
    sheet.addRow([
      'Kode',
      'Pos Aktivitas',
      'Tanpa Pembatasan',
      'Dengan Pembatasan',
      'Total',
    ]),
  )

  sheet.addRow(['', 'PENDAPATAN', '', '', '']).font = { bold: true }
  for (const r of report.revenues) {
    addTriRow(sheet, r.accountCode, r.accountName, r)
  }
  for (const c of report.contraRevenues) {
    addTriRow(sheet, c.accountCode, `${c.accountName} (Pengurang)`, {
      unrestrictedCents: -c.unrestrictedCents,
      restrictedCents: -c.restrictedCents,
      totalCents: -c.totalCents,
    })
  }
  addTriRow(sheet, '', 'Pendapatan Neto', report.netRevenue, true)

  sheet.addRow(['', 'BEBAN', '', '', '']).font = { bold: true }
  for (const e of report.expenses) {
    addTriRow(sheet, e.accountCode, e.accountName, e)
  }
  addTriRow(sheet, '', 'Total Beban', report.totalExpense, true)

  addTriRow(sheet, '', 'SURPLUS / (DEFISIT)', report.surplusDeficit, true)
  addTriRow(
    sheet,
    '',
    'Reklasifikasi Antar Pembatasan',
    report.netAssetReclassification,
  )
  addTriRow(
    sheet,
    '',
    'Perubahan Aset Neto Lainnya (Saldo Awal / Penyesuaian)',
    report.netAssetOtherChanges,
  )
  addTriRow(
    sheet,
    '',
    'Kenaikan / (Penurunan) Aset Neto',
    report.changeInNetAssets,
    true,
  )
  addTriRow(sheet, '', 'Aset Neto Awal Periode', report.beginningNetAssets)
  addTriRow(sheet, '', 'Aset Neto Akhir Periode', report.endingNetAssets, true)
}

export function writeBalanceSheetSheet(
  workbook: ExcelJS.Workbook,
  report: BalanceSheetReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Laporan Posisi Keuangan')
  sheet.columns = [
    { width: 12 },
    { width: 38 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ]
  const period = `Per Tanggal: ${formatWibDate(report.asOfDate)}`
  appendLetterhead(
    sheet,
    profile,
    'LAPORAN POSISI KEUANGAN / NERACA (ISAK 35)',
    period,
    5,
  )

  styleHeaderRow(
    sheet.addRow([
      'Kode',
      'Akun',
      'Tanpa Pembatasan',
      'Dengan Pembatasan',
      'Total',
    ]),
  )

  sheet.addRow(['', 'ASET', '', '', '']).font = { bold: true }
  for (const item of report.assetItems) {
    addTriRow(sheet, item.accountCode, item.accountName, item)
  }
  addTriRow(sheet, '', 'TOTAL ASET', report.totals.assets, true)

  sheet.addRow(['', 'LIABILITAS', '', '', '']).font = { bold: true }
  for (const item of report.liabilityItems) {
    addTriRow(sheet, item.accountCode, item.accountName, item)
  }
  addTriRow(sheet, '', 'TOTAL LIABILITAS', report.totals.liabilities, true)

  sheet.addRow(['', 'ASET NETO', '', '', '']).font = { bold: true }
  for (const item of report.netAssetItems) {
    addTriRow(sheet, item.accountCode, item.accountName, item)
  }
  addTriRow(
    sheet,
    '',
    'Akumulasi Surplus / (Defisit)',
    report.accumulatedSurplus,
  )
  addTriRow(sheet, '', 'TOTAL ASET NETO', report.totals.netAssets, true)
  addTriRow(
    sheet,
    '',
    'TOTAL LIABILITAS DAN ASET NETO',
    report.totals.liabilitiesAndNetAssets,
    true,
  )
}
