import { h } from 'vue'
import { Power } from '@lucide/vue'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import { FUND_KIND_LABELS, RESTRICTION_LABELS } from '../../shared/config'
import { formatRupiah } from '../../shared/format'
import type { FundItem, TableColumn } from '../../shared/types'

export interface FundColumnHandlers {
  onManage: (fund: FundItem) => void
  onEdit: (fund: FundItem) => void
  onToggleStatus: (fund: FundItem) => void
  onDelete: (fund: FundItem) => Promise<void>
}

export function createFundColumns(
  handlers: FundColumnHandlers,
): TableColumn<FundItem>[] {
  return [
    {
      accessorKey: 'code',
      header: 'Kode',
      meta: {
        align: 'left',
        mobileLabel: 'Kode',
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.code),
    },
    {
      accessorKey: 'name',
      header: 'Nama Pos',
      meta: {
        strong: true,
        mobile: 'title',
      },
      cell: ({ row }) =>
        h('div', { class: 'flex items-center gap-1.5' }, [
          h('span', row.original.name),
          row.original.isSystem
            ? h(Badge, { variant: 'outline' }, () => 'Sistem')
            : null,
        ]),
    },
    {
      accessorKey: 'restriction',
      header: 'Pembatasan',
      meta: {
        align: 'center',
        mobileLabel: 'Pembatasan',
        mobileValue: (row: FundItem) => RESTRICTION_LABELS[row.restriction],
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant:
              row.original.restriction === 'RESTRICTED' ? 'warning' : 'info',
          },
          () => RESTRICTION_LABELS[row.original.restriction],
        ),
    },
    {
      accessorKey: 'kind',
      header: 'Jenis',
      meta: {
        align: 'center',
        mobileLabel: 'Jenis',
        mobileValue: (row: FundItem) => FUND_KIND_LABELS[row.kind],
      },
      cell: ({ row }) => FUND_KIND_LABELS[row.original.kind],
    },
    {
      accessorKey: 'cashBalance',
      header: 'Saldo Kas',
      meta: {
        align: 'right',
        mobileLabel: 'Saldo Kas',
        mobileValue: (row: FundItem) => formatRupiah(row.cashBalance),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums' },
          formatRupiah(row.original.cashBalance),
        ),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: FundItem) => (row.isActive ? 'Aktif' : 'Nonaktif'),
      },
      cell: ({ row }) =>
        h(
          Badge,
          { variant: row.original.isActive ? 'success' : 'secondary' },
          () => (row.original.isActive ? 'Aktif' : 'Nonaktif'),
        ),
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) =>
        h(ActionCell, {
          'data-fund-code': row.original.code,
          manageLabel: 'Kategori',
          editLabel: 'Ubah',
          deleteLabel: 'Hapus',
          deleteTitle: `Hapus Pos ${row.original.name}?`,
          deleteDescription:
            'Pos yang sudah memiliki kategori atau transaksi tidak dapat dihapus.',
          hideDelete: row.original.isSystem,
          items: row.original.isSystem
            ? []
            : [
                {
                  label: row.original.isActive ? 'Nonaktifkan' : 'Aktifkan',
                  icon: Power,
                  onClick: () => handlers.onToggleStatus(row.original),
                },
              ],
          onManage: () => handlers.onManage(row.original),
          onEdit: () => handlers.onEdit(row.original),
          onDelete: async ({
            closeAlert,
            setLoading,
          }: {
            closeAlert: () => void
            setLoading: (state: boolean) => void
          }) => {
            setLoading(true)
            try {
              await handlers.onDelete(row.original)
              setLoading(false)
              closeAlert()
            } catch {
              setLoading(false)
            }
          },
        }),
    },
  ]
}
