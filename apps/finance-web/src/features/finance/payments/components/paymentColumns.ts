import { h, type Component } from 'vue'
import { Download, Printer, UploadCloud, XCircle } from '@lucide/vue'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@mts241alikhlash/ui/tooltip'
import {
  PAYER_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  CashAccountItem,
  StudentPaymentItem,
  TableColumn,
} from '../../shared/types'
import type { PayerDirectoryEntry } from '../composables/usePayments'

export interface PaymentColumnOptions {
  cashAccountsById: ReadonlyMap<string, CashAccountItem>
  payerDirectory: ReadonlyMap<string, PayerDirectoryEntry>
  canCreate: boolean
  canVoid: boolean
  onPrintReceipt: (row: StudentPaymentItem) => void
  onUploadProof: (row: StudentPaymentItem) => void
  onDownloadProof: (row: StudentPaymentItem) => void
  onVoid: (row: StudentPaymentItem) => void
}

function renderStatusBadge(row: StudentPaymentItem) {
  const badge = h(
    Badge,
    { variant: PAYMENT_STATUS_VARIANTS[row.status] },
    () => PAYMENT_STATUS_LABELS[row.status],
  )
  if (!row.voidReason) return badge
  return h(TooltipProvider, null, () =>
    h(Tooltip, null, {
      default: () => [
        h(TooltipTrigger, { asChild: true }, () => badge),
        h(TooltipContent, null, () => row.voidReason),
      ],
    }),
  )
}

export function createPaymentColumns(
  options: PaymentColumnOptions,
): TableColumn<StudentPaymentItem>[] {
  return [
    {
      id: 'receiptNumber',
      accessorKey: 'receiptNumber',
      header: 'No. Kuitansi',
      meta: {
        strong: true,
        mobile: 'title',
        sortable: true,
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.receiptNumber),
    },
    {
      id: 'paymentDate',
      accessorKey: 'paymentDate',
      header: 'Tanggal',
      meta: {
        sortable: true,
        mobileLabel: 'Tanggal',
        mobileValue: (row) => formatAccountingDate(row.paymentDate),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatAccountingDate(row.original.paymentDate),
        ),
    },
    {
      id: 'payerUserId',
      accessorKey: 'payerUserId',
      header: 'Pembayar',
      meta: {
        mobileLabel: 'Pembayar',
        mobileValue: (row) => {
          const entry = options.payerDirectory.get(row.payerUserId)
          return entry ? `${entry.name} (${entry.code})` : row.payerUserId
        },
      },
      cell: ({ row }) => {
        const entry = options.payerDirectory.get(row.original.payerUserId)
        if (!entry) {
          return h(
            'span',
            { class: 'tabular-nums text-muted-foreground' },
            row.original.payerUserId,
          )
        }
        return h('div', { class: 'flex flex-col' }, [
          h('span', entry.name),
          h(
            'span',
            { class: 'text-control text-muted-foreground tabular-nums' },
            `${entry.code} · ${PAYER_KIND_LABELS[entry.kind]}`,
          ),
        ])
      },
    },
    {
      id: 'cashAccountId',
      header: 'Akun Kas',
      meta: {
        mobileLabel: 'Akun Kas',
        mobileValue: (row) =>
          options.cashAccountsById.get(row.cashAccountId)?.name ?? '-',
      },
      cell: ({ row }) =>
        options.cashAccountsById.get(row.original.cashAccountId)?.name ?? '-',
    },
    {
      id: 'paymentMethod',
      accessorKey: 'paymentMethod',
      header: 'Metode',
      meta: {
        mobileLabel: 'Metode',
        mobileValue: (row) => PAYMENT_METHOD_LABELS[row.paymentMethod],
      },
      cell: ({ row }) => PAYMENT_METHOD_LABELS[row.original.paymentMethod],
    },
    {
      id: 'totalAmount',
      accessorKey: 'totalAmount',
      header: 'Total Bayar',
      meta: {
        align: 'right',
        sortable: true,
        mobileLabel: 'Total Bayar',
        mobileValue: (row) => formatRupiah(row.totalAmount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.totalAmount),
        ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row) => PAYMENT_STATUS_LABELS[row.status],
      },
      cell: ({ row }) => renderStatusBadge(row.original),
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => {
        const payment = row.original
        const items: {
          label: string
          icon?: Component
          destructive?: boolean
          onClick: () => void
        }[] = [
          {
            label: 'Cetak Kuitansi',
            icon: Printer,
            onClick: () => options.onPrintReceipt(payment),
          },
        ]

        if (payment.proofFileId) {
          items.push({
            label: 'Unduh Bukti',
            icon: Download,
            onClick: () => options.onDownloadProof(payment),
          })
        }

        if (options.canCreate && payment.status !== 'VOIDED') {
          items.push({
            label: payment.proofFileId ? 'Ganti Bukti' : 'Unggah Bukti',
            icon: UploadCloud,
            onClick: () => options.onUploadProof(payment),
          })
        }

        if (options.canVoid && payment.status === 'POSTED') {
          items.push({
            label: 'Batalkan',
            icon: XCircle,
            destructive: true,
            onClick: () => options.onVoid(payment),
          })
        }

        if (items.length === 1) {
          return h(
            Button,
            {
              type: 'button',
              variant: 'ghost',
              size: 'sm',
              'data-testid': `payment-receipt-button-${payment.id}`,
              onClick: items[0].onClick,
            },
            () => items[0].label,
          )
        }

        return h(ActionCell, {
          'data-payment-id': payment.id,
          hideEdit: true,
          hideDelete: true,
          items,
        })
      },
    },
  ]
}
