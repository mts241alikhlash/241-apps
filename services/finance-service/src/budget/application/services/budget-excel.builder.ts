import { Injectable } from '@nestjs/common'
import ExcelJS from 'exceljs'
import {
  appendLetterhead,
  formatMoneyCells,
  moneyValue,
  styleHeaderRow,
  styleTotalRow,
} from '../../../core/excel/excel-format.helper.js'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import { formatWibDate } from '../../../shared/domain/date.policy.js'
import type {
  BudgetRealizationLine,
  BudgetRealizationReport,
} from '../../domain/entities/budget.entity.js'

@Injectable()
export class BudgetExcelBuilder {
  async buildRealizationWorkbook(
    report: BudgetRealizationReport,
    profile: SchoolProfile | null,
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = '241 Finance'
    workbook.created = new Date()

    const sheet = workbook.addWorksheet('Realisasi RAPBM')
    sheet.columns = [
      { width: 22 },
      { width: 20 },
      { width: 32 },
      { width: 12 },
      { width: 18 },
      { width: 18 },
      { width: 18 },
      { width: 14 },
    ]

    const subtitle = `${report.plan.name} (Versi ${report.plan.version} - ${report.plan.status}) | Periode: ${formatWibDate(report.plan.startDate)} s.d. ${formatWibDate(report.plan.endDate)}`
    appendLetterhead(
      sheet,
      profile,
      'LAPORAN REALISASI ANGGARAN (RAPBM)',
      subtitle,
      8,
    )

    styleHeaderRow(
      sheet.addRow([
        'Pos / Dana',
        'Kode Kategori',
        'Nama Kategori',
        'Arah',
        'Pagu / Target (Rp)',
        'Realisasi (Rp)',
        'Sisa / Selisih (Rp)',
        'Serapan (%)',
      ]),
    )

    const inflowLines = report.lines.filter(
      (line) => line.direction === 'INFLOW',
    )
    const outflowLines = report.lines.filter(
      (line) => line.direction === 'OUTFLOW',
    )

    this.appendSection(
      sheet,
      'PENDAPATAN / PENERIMAAN (INFLOW)',
      inflowLines,
      'Total Penerimaan RAPBM',
      report.totals.plannedInflowCents,
      report.totals.realizedInflowCents,
      report.totals.inflowRealizationPercent,
    )

    sheet.addRow([])

    this.appendSection(
      sheet,
      'BELANJA / PENGELUARAN (OUTFLOW)',
      outflowLines,
      'Total Pengeluaran RAPBM',
      report.totals.plannedOutflowCents,
      report.totals.realizedOutflowCents,
      report.totals.outflowAbsorptionPercent,
    )

    if (report.unbudgetedLines.length > 0) {
      sheet.addRow([])
      const heading = sheet.addRow([
        'REALISASI DI LUAR PAGU (UNBUDGETED)',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
      ])
      heading.font = { bold: true }
      for (const line of report.unbudgetedLines) {
        this.appendLineRow(sheet, line)
      }
    }

    sheet.addRow([])
    const plannedSurplus =
      report.totals.plannedInflowCents - report.totals.plannedOutflowCents
    const realizedSurplus =
      report.totals.totalInflowRealizedCents -
      report.totals.totalOutflowRealizedCents
    styleTotalRow(
      sheet.addRow([
        'SURPLUS / (DEFISIT) BERSIH',
        '',
        '',
        '',
        moneyValue(plannedSurplus),
        moneyValue(realizedSurplus),
        moneyValue(plannedSurplus - realizedSurplus),
        '',
      ]),
      [5, 6, 7],
    )

    const arrayBuffer = await workbook.xlsx.writeBuffer()
    return Buffer.from(arrayBuffer)
  }

  private appendSection(
    sheet: ExcelJS.Worksheet,
    headingLabel: string,
    lines: readonly BudgetRealizationLine[],
    totalLabel: string,
    plannedTotalCents: bigint,
    realizedTotalCents: bigint,
    percent: number | null,
  ): void {
    const headingRow = sheet.addRow([headingLabel, '', '', '', '', '', '', ''])
    headingRow.font = { bold: true }

    for (const line of lines) {
      this.appendLineRow(sheet, line)
    }

    styleTotalRow(
      sheet.addRow([
        totalLabel,
        '',
        '',
        '',
        moneyValue(plannedTotalCents),
        moneyValue(realizedTotalCents),
        moneyValue(plannedTotalCents - realizedTotalCents),
        percent === null ? '-' : `${percent.toFixed(2)}%`,
      ]),
      [5, 6, 7],
    )
  }

  private appendLineRow(
    sheet: ExcelJS.Worksheet,
    line: BudgetRealizationLine,
  ): void {
    const row = sheet.addRow([
      line.fundName,
      line.categoryCode,
      line.categoryName,
      line.direction,
      moneyValue(line.plannedAmountCents),
      moneyValue(line.realizedAmountCents),
      moneyValue(line.remainingAmountCents),
      line.absorptionPercent === null
        ? '-'
        : `${line.absorptionPercent.toFixed(2)}%`,
    ])
    formatMoneyCells(row, [5, 6, 7])
  }
}
