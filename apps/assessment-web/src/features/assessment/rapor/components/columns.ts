import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { Badge } from '@mts241alikhlash/ui/badge'
import type { RaporData } from '../types'

export const formatAverage = (row: RaporData) => {
  const val = row.totalAverage
  return val !== null && val !== undefined ? Number(val).toFixed(2) : '-'
}

export const semesterText = (row: RaporData) => {
  const semester = row.enrollment?.semester
  const year = semester?.academicYear?.name
  const term =
    semester?.type?.name === 'ODD'
      ? 'Ganjil'
      : semester?.type?.name === 'EVEN'
        ? 'Genap'
        : null
  return [term, year].filter(Boolean).join(' – ') || '-'
}

export const classroomText = (row: RaporData) =>
  row.enrollment?.classroom?.code ?? '-'

export const columns: ColumnDef<RaporData>[] = [
  {
    accessorKey: 'nis',
    header: 'NIS',
    meta: {
      align: 'center',
      mobileLabel: 'NIS',
      mobileValue: (row: RaporData) => row.enrollment?.student?.nis || '-',
    },
    cell: ({ row }) => row.original.enrollment?.student?.nis || '-',
  },
  {
    accessorKey: 'name',
    header: 'Nama Siswa',
    meta: { align: 'left', strong: true, mobileLabel: 'Nama Siswa' },
    cell: ({ row }) =>
      row.original.enrollment?.student?.user?.profile?.name ?? '-',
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
    accessorKey: 'className',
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
    cell: ({ row }) => row.original.rank ?? '-',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    meta: {
      align: 'center',
      mobileLabel: 'Status',
      mobileValue: (row: RaporData) =>
        row.isPublished ? 'Published' : 'Draft',
    },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.original.isPublished ? 'success' : 'warning' },
        () => (row.original.isPublished ? 'Published' : 'Draft'),
      ),
  },
]
