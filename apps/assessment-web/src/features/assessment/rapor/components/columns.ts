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

export type RaporRow = RaporData & { no: number }

const studentOf = (row: RaporData) => row.enrollment?.student

export const columns: ColumnDef<RaporRow>[] = [
  { id: 'no', header: 'No', cell: ({ row }) => row.original.no },
  {
    id: 'name',
    header: 'Nama Siswa',
    meta: { align: 'left', strong: true, mobile: 'title', sortable: true },
    accessorFn: (row) => studentOf(row)?.user?.profile?.name ?? '',
    cell: ({ row }) => studentOf(row.original)?.user?.profile?.name ?? '-',
  },
  {
    id: 'nis',
    header: 'NIS',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => studentOf(row)?.nis ?? '',
    cell: ({ row }) => studentOf(row.original)?.nis || '-',
  },
  {
    id: 'nisn',
    header: 'NISN',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => studentOf(row)?.nisn ?? '',
    cell: ({ row }) => studentOf(row.original)?.nisn || '-',
  },
  {
    id: 'gender',
    header: 'L/P',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => studentOf(row)?.user?.profile?.gender ?? '',
    cell: ({ row }) => {
      const gender = studentOf(row.original)?.user?.profile?.gender
      return gender === 'MALE' ? 'L' : gender === 'FEMALE' ? 'P' : '-'
    },
  },
  {
    id: 'average',
    header: 'Rata-rata',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => row.totalAverage ?? -1,
    cell: ({ row }) => formatAverage(row.original),
  },
  {
    id: 'rank',
    header: 'Peringkat',
    meta: { align: 'center', sortable: true },
    accessorFn: (row) => row.rank ?? Number.MAX_SAFE_INTEGER,
    cell: ({ row }) => row.original.rank ?? '-',
  },
  {
    id: 'status',
    header: 'Status',
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.original.isPublished ? 'success' : 'warning' },
        () => (row.original.isPublished ? 'Diterbitkan' : 'Draf'),
      ),
  },
]
