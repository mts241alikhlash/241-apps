import type { BillLineItem, FeeTypeItem } from '../../shared/types'

export const ACTIVITY_GROUP_ORDER = [
  'PPDB',
  'SPP',
  'LDKS',
  'PAT',
  'ASAS',
  'UJIAN_AKHIR',
  'LAINNYA',
] as const

export type ActivityGroupKey = (typeof ACTIVITY_GROUP_ORDER)[number]

export const ACTIVITY_GROUP_LABELS: Record<ActivityGroupKey, string> = {
  PPDB: 'PPDB',
  SPP: 'SPP',
  LDKS: 'LDKS',
  PAT: 'PAT',
  ASAS: 'ASAS',
  UJIAN_AKHIR: 'Ujian Akhir',
  LAINNYA: 'Lainnya',
}

export function classifyActivityGroup(
  item: BillLineItem,
  feeTypesById: ReadonlyMap<string, FeeTypeItem>,
): ActivityGroupKey {
  const feeType = feeTypesById.get(item.feeTypeId)
  const code = feeType?.code.toUpperCase() ?? ''
  const desc = item.description.toUpperCase()

  if (code.startsWith('PPDB_') || code === 'PPDB' || desc.includes('PPDB')) {
    return 'PPDB'
  }
  if (code.startsWith('SPP') || /\bSPP\b/.test(desc)) {
    return 'SPP'
  }
  if (code === 'LDKS' || /\bLDKS\b/.test(desc)) {
    return 'LDKS'
  }
  if (code === 'PAT' || /\bPAT\b/.test(desc)) {
    return 'PAT'
  }
  if (code === 'ASAS' || /\bASAS\b/.test(desc)) {
    return 'ASAS'
  }
  if (code === 'UJIAN_AKHIR' || desc.includes('UJIAN AKHIR')) {
    return 'UJIAN_AKHIR'
  }
  return 'LAINNYA'
}
