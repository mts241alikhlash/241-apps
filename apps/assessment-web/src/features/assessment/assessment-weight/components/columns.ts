import type { ColumnDef } from '@tanstack/vue-table'
import { h } from 'vue'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge, type BadgeVariants } from '@mts241alikhlash/ui/badge'
import {
  ASSESSMENT_WEIGHT_TOTAL,
  WEIGHT_PARTS,
  WEIGHT_PART_LABELS,
  type PartWeights,
  type WeightPart,
} from '../types'

export interface AssessmentWeightRow {
  id: string
  classroomId: string
  subjectId: string
  classroomCode: string
  subjectName: string
  weights: PartWeights | null
}

function weightStatus(row: AssessmentWeightRow): {
  label: string
  variant: BadgeVariants['variant']
} {
  if (!row.weights) {
    return { label: '-', variant: 'outline' }
  }
  const total = WEIGHT_PARTS.reduce(
    (sum, part) => sum + (row.weights?.[part] ?? 0),
    0,
  )
  if (Math.round(total * 100) / 100 === ASSESSMENT_WEIGHT_TOTAL) {
    return { label: 'Lengkap', variant: 'success' }
  }
  if (total === 0) {
    return { label: 'Belum Diatur (50:50)', variant: 'outline' }
  }
  return { label: 'Belum Lengkap', variant: 'warning' }
}

function formatWeight(row: AssessmentWeightRow, part: WeightPart): string {
  if (!row.weights) return '-'
  return `${row.weights[part] ?? 0}%`
}

export function createAssessmentWeightColumns(options: {
  canUpdate: boolean
  onEdit: (row: AssessmentWeightRow) => void
  showSubject?: boolean
}): ColumnDef<AssessmentWeightRow>[] {
  const weightColumns: ColumnDef<AssessmentWeightRow>[] = WEIGHT_PARTS.map(
    (part) => ({
      id: part,
      header: WEIGHT_PART_LABELS[part],
      meta: {
        align: 'center',
        mobileLabel: WEIGHT_PART_LABELS[part],
        mobileValue: (row: AssessmentWeightRow) => formatWeight(row, part),
      },
      cell: ({ row }) => formatWeight(row.original, part),
    }),
  )

  const subjectColumn: ColumnDef<AssessmentWeightRow>[] =
    options.showSubject === false
      ? []
      : [
          {
            accessorKey: 'subjectName',
            header: 'Mata Pelajaran',
            meta: {
              align: 'left',
              strong: true,
              mobileLabel: 'Mata Pelajaran',
            },
            cell: ({ row }) => row.original.subjectName,
          },
        ]

  return [
    ...subjectColumn,
    {
      accessorKey: 'classroomCode',
      header: 'Kelas',
      meta: {
        sortKind: 'grade',
        align: 'center',
        mobileLabel: 'Kelas',
        mobileValue: (row: AssessmentWeightRow) => row.classroomCode,
      },
      cell: ({ row }) => row.original.classroomCode,
    },
    ...weightColumns,
    {
      id: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: AssessmentWeightRow) => weightStatus(row).label,
      },
      cell: ({ row }) => {
        const { label, variant } = weightStatus(row.original)
        return h(Badge, { variant }, () => label)
      },
    },
    ...(options.canUpdate
      ? [
          {
            id: 'actions',
            header: 'Aksi',
            enableSorting: false,
            meta: { align: 'center' as const },
            cell: ({ row }: { row: { original: AssessmentWeightRow } }) =>
              h(ActionCell, {
                editLabel: 'Atur',
                hideDelete: true,
                onEdit: () => options.onEdit(row.original),
              }),
          },
        ]
      : []),
  ]
}
