import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import type { RaporData } from '../types'
import { classroomText, formatAverage, semesterText } from './columns'

export const createMyRaporColumns = (
  onView: (rapor: RaporData) => void,
): ColumnDef<RaporData>[] => [
  {
    id: 'semester',
    header: 'Semester',
    meta: { align: 'left', strong: true, mobileLabel: 'Semester' },
    cell: ({ row }) => semesterText(row.original),
  },
  {
    id: 'grade',
    header: 'Tingkat',
    meta: {
      sortKind: 'grade',
      align: 'center',
      mobileLabel: 'Tingkat',
      mobileValue: (row: RaporData) =>
        gradeText(row.enrollment?.classroom?.gradeName),
    },
    cell: ({ row }) => gradeText(row.original.enrollment?.classroom?.gradeName),
  },
  {
    id: 'classroom',
    header: 'Kelas',
    meta: {
      sortKind: 'grade',
      align: 'center',
      mobileLabel: 'Kelas',
      mobileValue: classroomText,
    },
    cell: ({ row }) => classroomText(row.original),
  },
  {
    accessorKey: 'totalAverage',
    header: 'Rata-rata',
    meta: {
      align: 'center',
      mobileLabel: 'Rata-rata',
      mobileValue: formatAverage,
    },
    cell: ({ row }) => formatAverage(row.original),
  },
  {
    accessorKey: 'rank',
    header: 'Peringkat',
    meta: {
      align: 'center',
      mobileLabel: 'Peringkat',
      mobileValue: (row: RaporData) => row.rank ?? '-',
    },
    cell: ({ row }) =>
      row.original.rank !== null && row.original.rank !== undefined
        ? String(row.original.rank)
        : '-',
  },
  {
    id: 'status',
    header: 'Status',
    meta: {
      align: 'center',
      mobileLabel: 'Status',
      mobileValue: () => 'Terbit',
    },
    cell: () => h(Badge, { variant: 'success' }, () => 'Terbit'),
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        viewLabel: 'Lihat Rapor',
        hideEdit: true,
        hideDelete: true,
        onView: () => onView(row.original),
      }),
  },
]
