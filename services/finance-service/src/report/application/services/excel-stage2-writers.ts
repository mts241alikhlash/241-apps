import type ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import { formatWibDate } from '../../../shared/domain/date.policy.js'
import type {
  ArrearsReport,
  SavingsRecapReport,
} from '../../domain/entities/stage2-report.entity.js'
import {
  appendLetterhead,
  formatMoneyCells,
  moneyValue,
  styleHeaderRow,
  styleTotalRow,
} from '../../../core/excel/excel-format.helper.js'

export function writeArrearsSheet(
  workbook: ExcelJS.Workbook,
  report: ArrearsReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Rekap Tunggakan')
  sheet.columns = [
    { width: 6 },
    { width: 14 },
    { width: 18 },
    { width: 32 },
    { width: 18 },
    { width: 14 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
  ]
  const subtitle = `Per Tanggal: ${formatWibDate(report.asOfDate)}`
  appendLetterhead(
    sheet,
    profile,
    'REKAP PIUTANG & TUNGGAKAN SANTRI / PPDB',
    subtitle,
    9,
  )

  styleHeaderRow(
    sheet.addRow([
      'No',
      'Jenis',
      'NIS / No. Reg',
      'Nama Pembayar',
      'Kelas / Gelombang',
      'Jml Tagihan',
      'Cicilan Berjalan (Rp)',
      'Menunggak / Jatuh Tempo (Rp)',
      'Total Sisa Piutang (Rp)',
    ]),
  )

  report.items.forEach((item, index) => {
    const row = sheet.addRow([
      index + 1,
      item.payerKind === 'APPLICANT' ? 'CALON PPDB' : 'SANTRI',
      item.payerCode,
      item.payerName,
      item.gradeName ?? item.waveName ?? '-',
      item.openBillCount,
      moneyValue(item.runningInstallmentRemainingCents),
      moneyValue(item.overdueAmountCents),
      moneyValue(item.totalRemainingCents),
    ])
    formatMoneyCells(row, [7, 8, 9])
  })

  styleTotalRow(
    sheet.addRow([
      '',
      '',
      '',
      'TOTAL',
      '',
      report.totals.openBillCount,
      moneyValue(report.totals.runningInstallmentRemainingCents),
      moneyValue(report.totals.overdueAmountCents),
      moneyValue(report.totals.totalRemainingCents),
    ]),
    [7, 8, 9],
  )
}

export function writeSavingsRecapSheet(
  workbook: ExcelJS.Workbook,
  report: SavingsRecapReport,
  profile: SchoolProfile | null,
): void {
  const sheet = workbook.addWorksheet('Rekap Tabungan')
  sheet.columns = [
    { width: 6 },
    { width: 16 },
    { width: 32 },
    { width: 14 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
  ]
  const subtitle = `Per Tanggal: ${formatWibDate(report.asOfDate)}`
  appendLetterhead(sheet, profile, 'REKAP TABUNGAN SANTRI', subtitle, 7)

  styleHeaderRow(
    sheet.addRow([
      'No',
      'NIS',
      'Nama Santri',
      'Status',
      'Total Setoran (Rp)',
      'Total Penarikan (Rp)',
      'Saldo Tabungan (Rp)',
    ]),
  )

  report.items.forEach((item, index) => {
    const row = sheet.addRow([
      index + 1,
      item.nis ?? '-',
      item.studentName ?? item.userId,
      item.isActive ? 'AKTIF' : 'NONAKTIF',
      moneyValue(item.totalDepositsCents),
      moneyValue(item.totalWithdrawalsCents),
      moneyValue(item.currentBalanceCents),
    ])
    formatMoneyCells(row, [5, 6, 7])
  })

  styleTotalRow(
    sheet.addRow([
      '',
      '',
      'TOTAL LIABILITAS TABUNGAN',
      '',
      moneyValue(report.totals.totalDepositsCents),
      moneyValue(report.totals.totalWithdrawalsCents),
      moneyValue(report.totals.totalSavingsLiabilityCents),
    ]),
    [5, 6, 7],
  )
}
