import { h } from 'vue'
import { Lock, LockOpen } from '@lucide/vue'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import type { FiscalPeriodItem, TableColumn } from '../../shared/types'

export interface PeriodMonthRow {
  year: number
  month: number
  monthLabel: string
  status: FiscalPeriodItem['status']
  closedAt: string | null
  reopenReason: string | null
}

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeZone: 'Asia/Jakarta',
})

function formatTimestamp(iso: string | null): string {
  if (!iso) return '-'
  return DATE_FORMATTER.format(new Date(iso))
}

export interface PeriodColumnOptions {
  canClose: boolean
  canReopen: boolean
  onClose: (row: PeriodMonthRow) => void
  onReopen: (row: PeriodMonthRow) => void
}

export function createPeriodColumns(
  options: PeriodColumnOptions,
): TableColumn<PeriodMonthRow>[] {
  return [
    {
      accessorKey: 'month',
      header: 'Bulan',
      meta: {
        strong: true,
        mobile: 'title',
        mobileValue: (row: PeriodMonthRow) => row.monthLabel,
      },
      cell: ({ row }) => row.original.monthLabel,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: PeriodMonthRow) =>
          row.status === 'CLOSED' ? 'Ditutup' : 'Terbuka',
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant: row.original.status === 'CLOSED' ? 'secondary' : 'success',
          },
          () => (row.original.status === 'CLOSED' ? 'Ditutup' : 'Terbuka'),
        ),
    },
    {
      id: 'closedAt',
      header: 'Tanggal Tutup',
      meta: {
        align: 'center',
        mobileLabel: 'Tanggal Tutup',
        mobileValue: (row: PeriodMonthRow) => formatTimestamp(row.closedAt),
        sortValue: (row: PeriodMonthRow) => row.closedAt ?? '',
      },
      cell: ({ row }) => formatTimestamp(row.original.closedAt),
    },
    {
      id: 'reopenReason',
      header: 'Catatan Buka Kembali',
      meta: {
        align: 'left',
        mobileLabel: 'Catatan',
        mobileValue: (row: PeriodMonthRow) => row.reopenReason ?? '-',
      },
      cell: ({ row }) => row.original.reopenReason ?? '-',
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => {
        if (row.original.status === 'CLOSED') {
          return h(
            Button,
            {
              type: 'button',
              variant: 'outline',
              disabled: !options.canReopen,
              'data-testid': `reopen-month-${row.original.month}`,
              onClick: () => options.onReopen(row.original),
            },
            () => [h(LockOpen, { 'aria-hidden': 'true' }), 'Buka Kembali'],
          )
        }

        return h(
          Button,
          {
            type: 'button',
            variant: 'outline',
            disabled: !options.canClose,
            'data-testid': `close-month-${row.original.month}`,
            onClick: () => options.onClose(row.original),
          },
          () => [h(Lock, { 'aria-hidden': 'true' }), 'Tutup Periode'],
        )
      },
    },
  ]
}
