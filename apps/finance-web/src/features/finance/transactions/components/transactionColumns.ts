import { h } from 'vue'
import { Download, Send, XCircle } from '@lucide/vue'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@mts241alikhlash/ui/tooltip'
import {
  CASH_TRANSACTION_STATUS_LABELS,
  CASH_TRANSACTION_STATUS_VARIANTS,
  CATEGORY_DIRECTION_LABELS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  CashAccountItem,
  CashTransactionItem,
  FundItem,
  TableColumn,
} from '../../shared/types'

export interface TransactionColumnOptions {
  cashAccountsById: ReadonlyMap<string, CashAccountItem>
  fundsById: ReadonlyMap<string, FundItem>
  canEdit: boolean
  canSubmit: boolean
  canVoid: boolean
  onView: (row: CashTransactionItem) => void
  onEdit: (row: CashTransactionItem) => void
  onSubmit: (row: CashTransactionItem) => void
  onVoid: (row: CashTransactionItem) => void
  onDownloadProof: (row: CashTransactionItem) => void
}

function renderStatusBadge(row: CashTransactionItem) {
  const badge = h(
    Badge,
    { variant: CASH_TRANSACTION_STATUS_VARIANTS[row.status] },
    () => CASH_TRANSACTION_STATUS_LABELS[row.status],
  )
  const note = row.rejectionReason ?? row.voidReason
  if (!note) return badge
  return h(TooltipProvider, null, () =>
    h(Tooltip, null, {
      default: () => [
        h(TooltipTrigger, { asChild: true }, () => badge),
        h(TooltipContent, null, () => note),
      ],
    }),
  )
}

export function createTransactionColumns(
  options: TransactionColumnOptions,
): TableColumn<CashTransactionItem>[] {
  return [
    {
      id: 'documentNumber',
      accessorKey: 'documentNumber',
      header: 'No. Bukti',
      meta: {
        strong: true,
        mobile: 'title',
        sortable: true,
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.documentNumber),
    },
    {
      id: 'transactionDate',
      accessorKey: 'transactionDate',
      header: 'Tanggal',
      meta: {
        sortable: true,
        mobileLabel: 'Tanggal',
        mobileValue: (row: CashTransactionItem) =>
          formatAccountingDate(row.transactionDate),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatAccountingDate(row.original.transactionDate),
        ),
    },
    {
      id: 'direction',
      accessorKey: 'direction',
      header: 'Arah',
      meta: {
        align: 'center',
        mobileLabel: 'Arah',
        mobileValue: (row: CashTransactionItem) =>
          CATEGORY_DIRECTION_LABELS[row.direction],
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant:
              row.original.direction === 'INFLOW' ? 'success' : 'destructive',
          },
          () => CATEGORY_DIRECTION_LABELS[row.original.direction],
        ),
    },
    {
      id: 'fundId',
      header: 'Pos Dana',
      meta: {
        mobileLabel: 'Pos Dana',
        mobileValue: (row: CashTransactionItem) =>
          options.fundsById.get(row.fundId)?.name ?? '-',
      },
      cell: ({ row }) =>
        options.fundsById.get(row.original.fundId)?.name ?? '-',
    },
    {
      id: 'cashAccountId',
      header: 'Akun Kas',
      meta: {
        mobileLabel: 'Akun Kas',
        mobileValue: (row: CashTransactionItem) =>
          options.cashAccountsById.get(row.cashAccountId)?.name ?? '-',
      },
      cell: ({ row }) =>
        options.cashAccountsById.get(row.original.cashAccountId)?.name ?? '-',
    },
    {
      id: 'description',
      accessorKey: 'description',
      header: 'Uraian',
      meta: {
        truncate: true,
        mobileLabel: 'Uraian',
        mobileValue: (row: CashTransactionItem) => row.description,
      },
      cell: ({ row }) => row.original.description,
    },
    {
      id: 'amount',
      accessorKey: 'amount',
      header: 'Nominal',
      meta: {
        align: 'right',
        sortable: true,
        mobileLabel: 'Nominal',
        mobileValue: (row: CashTransactionItem) => formatRupiah(row.amount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.amount),
        ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: CashTransactionItem) =>
          CASH_TRANSACTION_STATUS_LABELS[row.status],
      },
      cell: ({ row }) => renderStatusBadge(row.original),
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => {
        const tx = row.original
        const editable =
          options.canEdit && (tx.status === 'DRAFT' || tx.status === 'REJECTED')
        const submittable =
          options.canSubmit &&
          tx.direction === 'OUTFLOW' &&
          (tx.status === 'DRAFT' || tx.status === 'REJECTED')
        const voidable = options.canVoid && tx.status === 'APPROVED'

        const items: {
          label: string
          icon?: typeof Send
          destructive?: boolean
          onClick: () => void
        }[] = []

        if (submittable) {
          items.push({
            label: 'Ajukan Persetujuan',
            icon: Send,
            onClick: () => options.onSubmit(tx),
          })
        }
        if (tx.proofFileId) {
          items.push({
            label: 'Unduh Bukti',
            icon: Download,
            onClick: () => options.onDownloadProof(tx),
          })
        }
        if (voidable) {
          items.push({
            label: 'Batalkan',
            icon: XCircle,
            destructive: true,
            onClick: () => options.onVoid(tx),
          })
        }

        return h(ActionCell, {
          'data-tx-id': tx.id,
          viewLabel: 'Detail',
          editLabel: 'Ubah',
          hideEdit: !editable,
          hideDelete: true,
          items,
          onView: () => options.onView(tx),
          onEdit: () => options.onEdit(tx),
        })
      },
    },
  ]
}
