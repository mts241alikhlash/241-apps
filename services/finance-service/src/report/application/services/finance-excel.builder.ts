import { Injectable } from '@nestjs/common'
import ExcelJS from 'exceljs'
import type { SchoolProfile } from '../../../platform/school-profile/school-profile.port.js'
import type { ReportExportPayload } from '../../domain/entities/report.entity.js'
import {
  writeGeneralLedgerSheet,
  writeTrialBalanceSheet,
} from './excel-gl-tb-writers.js'
import {
  writeActivitySheet,
  writeBalanceSheetSheet,
} from './excel-isak35-writers.js'
import {
  writeCashbookSheet,
  writeCashFlowSheet,
  writeFundCashbookSheet,
} from './excel-cash-writers.js'
import {
  writeArrearsSheet,
  writeSavingsRecapSheet,
} from './excel-stage2-writers.js'

@Injectable()
export class FinanceExcelBuilder {
  async build(
    payload: ReportExportPayload,
    profile: SchoolProfile | null,
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = '241 Finance'
    workbook.created = new Date()

    switch (payload.reportType) {
      case 'cashbook':
        writeCashbookSheet(workbook, payload.data, profile)
        break
      case 'fund-cashbook':
        writeFundCashbookSheet(workbook, payload.data, profile)
        break
      case 'general-ledger':
        writeGeneralLedgerSheet(workbook, payload.data, profile)
        break
      case 'trial-balance':
        writeTrialBalanceSheet(workbook, payload.data, profile)
        break
      case 'activity':
        writeActivitySheet(workbook, payload.data, profile)
        break
      case 'balance-sheet':
        writeBalanceSheetSheet(workbook, payload.data, profile)
        break
      case 'cash-flow':
        writeCashFlowSheet(workbook, payload.data, profile)
        break
      case 'arrears':
        writeArrearsSheet(workbook, payload.data, profile)
        break
      case 'savings-recap':
        writeSavingsRecapSheet(workbook, payload.data, profile)
        break
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer()
    return Buffer.from(arrayBuffer)
  }
}
