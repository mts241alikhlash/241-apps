import type { ColumnDef } from '@tanstack/vue-table'
import type { RdmPushDifference } from '../types'

export const rdmDifferenceColumns: ColumnDef<RdmPushDifference>[] = [
  { accessorKey: 'studentName', header: 'Nama' },
  {
    accessorKey: 'app',
    header: 'Aplikasi',
    cell: ({ row }) => row.original.app ?? '-',
  },
  { accessorKey: 'rdm', header: 'RDM' },
]
