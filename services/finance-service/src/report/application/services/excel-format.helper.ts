import type ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import { centsToNumber } from '../../../shared/domain/money.policy.js'

export const IDR_FORMAT = '#,##0;(#,##0);"-"'
const DEFAULT_SCHOOL_NAME = 'MTs Persis 241 Al-Ikhlash'

export function appendLetterhead(
  sheet: ExcelJS.Worksheet,
  profile: SchoolProfile | null,
  title: string,
  subtitle: string,
  columnCount: number,
): number {
  const schoolName = profile?.name?.trim() || DEFAULT_SCHOOL_NAME
  const metaParts = [
    profile?.address?.trim() || null,
    profile?.npsn ? `NPSN: ${profile.npsn}` : null,
    profile?.nsm ? `NSM: ${profile.nsm}` : null,
    profile?.phone ? `Telp: ${profile.phone}` : null,
  ].filter((part): part is string => Boolean(part))

  const row1 = sheet.addRow([schoolName])
  row1.font = { bold: true, size: 14 }
  row1.alignment = { horizontal: 'center' }
  sheet.mergeCells(1, 1, 1, columnCount)

  const row2 = sheet.addRow([metaParts.join(' | ') || ''])
  row2.font = { size: 10 }
  row2.alignment = { horizontal: 'center' }
  sheet.mergeCells(2, 1, 2, columnCount)

  const row3 = sheet.addRow([title])
  row3.font = { bold: true, size: 12 }
  row3.alignment = { horizontal: 'center' }
  sheet.mergeCells(3, 1, 3, columnCount)

  const row4 = sheet.addRow([subtitle])
  row4.font = { italic: true, size: 10 }
  row4.alignment = { horizontal: 'center' }
  sheet.mergeCells(4, 1, 4, columnCount)

  sheet.addRow([])
  return 6
}

export function styleHeaderRow(row: ExcelJS.Row): void {
  row.font = { bold: true }
  row.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2E8F0' },
    }
    cell.border = {
      top: { style: 'thin' },
      bottom: { style: 'thin' },
    }
  })
}

export function styleTotalRow(
  row: ExcelJS.Row,
  moneyColumns: readonly number[],
): void {
  row.font = { bold: true }
  for (const col of moneyColumns) {
    row.getCell(col).numFmt = IDR_FORMAT
  }
  row.eachCell((cell) => {
    cell.border = {
      top: { style: 'thin' },
      bottom: { style: 'double' },
    }
  })
}

export function formatMoneyCells(
  row: ExcelJS.Row,
  moneyColumns: readonly number[],
): void {
  for (const col of moneyColumns) {
    row.getCell(col).numFmt = IDR_FORMAT
  }
}

export function moneyValue(cents: bigint): number {
  return centsToNumber(cents)
}
