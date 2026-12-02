import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Badge } from '@mts241alikhlash/ui/badge'
import type { GradingProgress } from '../utils/sortRows'

const LABELS: Record<GradingProgress, string> = {
  DONE: 'Selesai',
  PARTIAL: 'Sebagian',
  NONE: 'Belum dinilai',
}

const VARIANTS = {
  DONE: 'outline',
  PARTIAL: 'secondary',
  NONE: 'destructive',
} as const

export const progressText = (progress: GradingProgress | null): string =>
  progress === null ? '-' : LABELS[progress]

export function gradingProgressColumn<T>(
  progressOf: (row: T) => GradingProgress | null,
): ColumnDef<T> {
  return {
    id: 'progress',
    header: 'Status',
    meta: {
      align: 'center',
      mobileLabel: 'Status',
      mobileValue: (row: T) => progressText(progressOf(row)),
    },
    cell: ({ row }) => {
      const progress = progressOf(row.original)
      return progress === null
        ? '-'
        : h(Badge, { variant: VARIANTS[progress] }, () => LABELS[progress])
    },
  }
}
