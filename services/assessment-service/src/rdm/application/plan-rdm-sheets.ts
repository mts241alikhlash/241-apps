import { BadRequestException } from '@nestjs/common'
import type { AssessmentItemWithDetails } from '../../assessment/domain/repositories/assessment-item.repository.js'
import type { SubjectGradeInput } from '../../report-card/application/services/calculate-subject-grades.js'
import {
  RDM_COMPONENT_NAME_MAX_LENGTH,
  RDM_MAX_SUMATIF_SHEETS,
} from '../constants/rdm.constants.js'
import { toRdmValue, type RdmKind } from '../domain/rdm-rules.js'
import type { RdmSheetPatch } from '../infrastructure/rdm-template-patcher.js'
import { buildSasCountError, sumatifSheets } from './rdm-assignment.helper.js'

export type RdmPlanItem = Pick<
  AssessmentItemWithDetails,
  'id' | 'name' | 'type' | 'maxScore' | 'material' | 'kktp'
>

export interface PlannedRdmSheet extends RdmSheetPatch {
  itemId: string
  itemIds: string[]
}

export interface PlanRdmSheetsInput {
  kind: RdmKind
  items: RdmPlanItem[]
  sumatifTypes: string[]
  sasType: string
  scoreMap: Map<string, Map<string, number | null>>
  students: [number, string][]
  typeWeights: SubjectGradeInput['typeWeights'] | null
  templateSheetCount: number
  itemIds?: string[]
  fallbackKktp?: number | null
}

export function eligibleRdmItems<T extends RdmPlanItem>(
  kind: RdmKind,
  items: T[],
  sumatifTypes: string[],
  sasType: string,
): T[] {
  const sumatifSet = new Set(sumatifTypes)
  return items.filter((item) =>
    kind === 'sumatif' ? sumatifSet.has(item.type) : item.type === sasType,
  )
}

export function planRdmSheets(input: PlanRdmSheetsInput): PlannedRdmSheet[] {
  const eligible = eligibleRdmItems(
    input.kind,
    input.items,
    input.sumatifTypes,
    input.sasType,
  )
  const sheets =
    input.kind === 'sumatif' && input.typeWeights
      ? planTypeWeighted(input, eligible, input.typeWeights)
      : planPerItem(input, eligible)
  const fallback = input.fallbackKktp ?? null
  return sheets.map((sheet) => ({
    ...sheet,
    material: sheet.material?.trim() ? sheet.material : sheet.name,
    kktp: sheet.kktp ?? fallback,
  }))
}

function planTypeWeighted(
  input: PlanRdmSheetsInput,
  eligible: RdmPlanItem[],
  typeWeights: SubjectGradeInput['typeWeights'],
): PlannedRdmSheet[] {
  if (eligible.length === 0) {
    throw new BadRequestException(
      'Tidak ada penilaian yang dapat dikirim ke template Sumatif ini',
    )
  }
  const sheets = sumatifSheets(
    eligible,
    input.scoreMap,
    input.students,
    typeWeights,
  ).map((sheet, index) => ({ ...sheet, sheetName: `SUM ${index + 1}` }))
  if (sheets.length > RDM_MAX_SUMATIF_SHEETS) {
    throw new BadRequestException(
      `Maksimal ${RDM_MAX_SUMATIF_SHEETS} penilaian per file RDM`,
    )
  }
  if (input.templateSheetCount !== sheets.length) {
    throw new BadRequestException(
      `Mapel ini memakai Rincian Sumatif, jadi Sumatif dikirim sebagai ${sheets.length} nilai (${sheets.map((sheet) => sheet.name).join(', ')}). Atur jumlah Sumatif di RDM menjadi ${sheets.length}, lalu unduh ulang templatenya.`,
    )
  }
  assertRdmNameLengths(sheets)
  return sheets
}

function planPerItem(
  input: PlanRdmSheetsInput,
  eligible: RdmPlanItem[],
): PlannedRdmSheet[] {
  const selected = selectItems(
    input.kind,
    input.sasType,
    input.items,
    eligible,
    input.itemIds,
  )
  return selected.map((item, index) => {
    const itemScores = input.scoreMap.get(item.id)
    const scores = new Map<number, number>()
    for (const [rowNumber, enrollmentId] of input.students) {
      const rawScore = itemScores?.get(enrollmentId) ?? null
      if (rawScore === null) continue
      scores.set(rowNumber, toRdmValue(rawScore, item.maxScore))
    }
    return {
      sheetName: input.kind === 'sas' ? 'SAS 1' : `SUM ${index + 1}`,
      itemId: item.id,
      itemIds: [item.id],
      name: item.name,
      material: item.material,
      kktp: item.kktp,
      scores,
    }
  })
}

function selectItems(
  kind: RdmKind,
  sasType: string,
  allItems: RdmPlanItem[],
  eligibleItems: RdmPlanItem[],
  requestedIds?: string[],
): RdmPlanItem[] {
  let selected: RdmPlanItem[]
  if (requestedIds && requestedIds.length > 0) {
    const uniqueIds = [...new Set(requestedIds)]
    const allById = new Map(allItems.map((item) => [item.id, item]))
    const eligibleById = new Map(eligibleItems.map((item) => [item.id, item]))
    const invalidIds = uniqueIds.filter((id) => !eligibleById.has(id))
    if (invalidIds.length > 0) {
      const labels = invalidIds.map((id) => allById.get(id)?.name ?? id)
      throw new BadRequestException(
        `Penilaian tidak dapat dikirim ke template ini: ${labels.join(', ')}`,
      )
    }
    selected = uniqueIds.flatMap((id) => {
      const found = eligibleById.get(id)
      return found ? [found] : []
    })
  } else {
    selected = [...eligibleItems]
  }

  selected.sort((a, b) => a.name.localeCompare(b.name))

  if (kind === 'sas') {
    if (selected.length !== 1) {
      throw buildSasCountError(sasType, selected)
    }
  } else if (selected.length === 0) {
    throw new BadRequestException(
      'Tidak ada penilaian yang dapat dikirim ke template Sumatif ini',
    )
  } else if (selected.length > RDM_MAX_SUMATIF_SHEETS) {
    throw new BadRequestException(
      `Maksimal ${RDM_MAX_SUMATIF_SHEETS} penilaian per file RDM`,
    )
  }

  assertUniqueSelectionNames(selected)
  assertRdmNameLengths(selected)
  return selected
}

function assertRdmNameLengths(items: { name: string }[]): void {
  const tooLong = items
    .map((item) => item.name.trim())
    .filter((name) => name.length > RDM_COMPONENT_NAME_MAX_LENGTH)
  if (tooLong.length > 0) {
    throw new BadRequestException(
      `Nama penilaian untuk RDM maksimal ${RDM_COMPONENT_NAME_MAX_LENGTH} karakter: ${tooLong.join(', ')}`,
    )
  }
}

function assertUniqueSelectionNames(items: RdmPlanItem[]): void {
  const byKey = new Map<string, RdmPlanItem[]>()
  for (const item of items) {
    const key = item.name.trim().toLowerCase()
    const list = byKey.get(key)
    if (list) list.push(item)
    else byKey.set(key, [item])
  }
  const duplicates: string[] = []
  for (const group of byKey.values()) {
    if (group.length < 2) continue
    for (const item of group) {
      const trimmed = item.name.trim()
      if (!duplicates.includes(trimmed)) duplicates.push(trimmed)
    }
  }
  if (duplicates.length > 0) {
    throw new BadRequestException(
      `Nama penilaian ganda: ${duplicates.join(', ')}`,
    )
  }
}
