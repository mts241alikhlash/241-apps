import type { ColumnDef } from '@tanstack/vue-table'
import { h } from 'vue'
import { Badge } from '@mts241alikhlash/ui/badge'
import { formatRdmDateTime } from '../rdm-dates'
import { RDM_PUSH_STEP_LABELS } from '../rdm-push-steps'
import type { RdmPushStatus, RdmPushStatusRow } from '../types'

const STATUS: Record<
  RdmPushStatus,
  { label: string; variant: 'success' | 'destructive' | 'outline' }
> = {
  SUCCESS: { label: 'Berhasil', variant: 'success' },
  FAILED: { label: 'Gagal', variant: 'destructive' },
  SKIPPED: { label: 'Dilewati', variant: 'outline' },
}

function lastPushText(row: RdmPushStatusRow): string {
  const last = row.lastPush
  if (!last) return '-'
  const step = last.step
    ? `${RDM_PUSH_STEP_LABELS[last.step] ?? last.step}: `
    : ''
  return `${formatRdmDateTime(last.createdAt)} · ${step}${last.message}`
}

export const rdmPushAllColumns: ColumnDef<RdmPushStatusRow>[] = [
  {
    accessorKey: 'className',
    header: 'Kelas',
    meta: { sortKind: 'grade' },
  },
  { accessorKey: 'subjectName', header: 'Mapel' },
  {
    accessorKey: 'teacherName',
    header: 'Guru',
    cell: ({ row }) => row.original.teacherName ?? '-',
  },
  {
    accessorKey: 'accountVerified',
    header: 'Akun RDM',
    cell: ({ row }) =>
      row.original.accountVerified ? 'Terverifikasi' : 'Belum',
  },
  {
    accessorKey: 'hasSnapshot',
    header: 'Snapshot',
    cell: ({ row }) => (row.original.hasSnapshot ? 'Ada' : 'Belum'),
  },
  {
    id: 'lastPush',
    accessorFn: (row) => row.lastPush?.createdAt ?? '',
    header: 'Terakhir dikirim',
    cell: ({ row }) => {
      const last = row.original.lastPush
      return h('div', { class: 'flex items-center gap-2' }, [
        last
          ? h(
              Badge,
              { variant: STATUS[last.status].variant },
              () => STATUS[last.status].label,
            )
          : null,
        h(
          'span',
          { class: 'text-muted-foreground' },
          lastPushText(row.original),
        ),
      ])
    },
  },
]
