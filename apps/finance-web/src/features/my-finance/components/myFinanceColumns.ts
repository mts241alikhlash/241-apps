import { h } from 'vue'
import { Eye, Printer } from '@lucide/vue'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@mts241alikhlash/ui/tooltip'
import {
  BILL_STATUS_LABELS,
  BILL_STATUS_VARIANTS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
  SAVINGS_TX_STATUS_LABELS,
  SAVINGS_TX_STATUS_VARIANTS,
  SAVINGS_TX_TYPE_LABELS,
  SAVINGS_TX_TYPE_VARIANTS,
} from '@/features/finance/shared/config'
import {
  formatAccountingDate,
  formatRupiah,
} from '@/features/finance/shared/format'
import type {
  StudentBillItem,
  StudentPaymentItem,
  StudentSavingsTransactionItem,
  TableColumn,
} from '@/features/finance/shared/types'
import {
  classifyInstallmentSchedule,
  formatMyBillPeriod,
  type InstallmentScheduleStatus,
} from '../services/myFinanceService'

const SCHEDULE_LABELS: Record<InstallmentScheduleStatus, string> = {
  OVERDUE: 'Menunggak',
  RUNNING: 'Cicilan Berjalan',
  SETTLED: 'Selesai',
}

const SCHEDULE_VARIANTS: Record<
  InstallmentScheduleStatus,
  'destructive' | 'info' | 'secondary'
> = {
  OVERDUE: 'destructive',
  RUNNING: 'info',
  SETTLED: 'secondary',
}

function renderBillStatusBadge(row: StudentBillItem) {
  const badge = h(
    Badge,
    { variant: BILL_STATUS_VARIANTS[row.status] },
    () => BILL_STATUS_LABELS[row.status],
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

function formatBillItemsSummary(row: StudentBillItem): string {
  const activeItems = row.items.filter((item) => !item.isVoided)
  if (activeItems.length === 0) return '-'
  return activeItems
    .map(
      (item) =>
        `${item.description} (Dibayar ${formatRupiah(item.paidAmount)}, Sisa ${formatRupiah(item.remainingAmount)})`,
    )
    .join('; ')
}

export function createMyBillColumns(options: {
  onView: (row: StudentBillItem) => void
}): TableColumn<StudentBillItem>[] {
  return [
    {
      id: 'billNumber',
      accessorKey: 'billNumber',
      header: 'No. Tagihan',
      meta: {
        strong: true,
        mobile: 'title',
        sortable: true,
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.billNumber),
    },
    {
      id: 'schedule',
      header: 'Jadwal Cicilan',
      meta: {
        align: 'center',
        mobileLabel: 'Jadwal Cicilan',
        mobileValue: (row) => SCHEDULE_LABELS[classifyInstallmentSchedule(row)],
      },
      cell: ({ row }) => {
        const schedule = classifyInstallmentSchedule(row.original)
        return h(
          Badge,
          { variant: SCHEDULE_VARIANTS[schedule] },
          () => SCHEDULE_LABELS[schedule],
        )
      },
    },
    {
      id: 'period',
      header: 'Jenis / Periode',
      meta: {
        mobileLabel: 'Jenis / Periode',
        mobileValue: formatMyBillPeriod,
      },
      cell: ({ row }) => formatMyBillPeriod(row.original),
    },
    {
      id: 'dueDate',
      accessorKey: 'dueDate',
      header: 'Jatuh Tempo',
      meta: {
        sortable: true,
        mobileLabel: 'Jatuh Tempo',
        mobileValue: (row) => formatAccountingDate(row.dueDate),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatAccountingDate(row.original.dueDate),
        ),
    },
    {
      id: 'items',
      header: 'Komponen Biaya',
      meta: {
        mobileLabel: 'Komponen Biaya',
        mobileValue: formatBillItemsSummary,
      },
      cell: ({ row }) => {
        const activeItems = row.original.items.filter((item) => !item.isVoided)
        if (activeItems.length === 0) return '-'
        return h(
          'ul',
          { class: 'space-y-1 text-control' },
          activeItems.map((item) =>
            h('li', { key: item.id, class: 'flex flex-col' }, [
              h(
                'span',
                { class: 'font-medium text-foreground' },
                item.description,
              ),
              h(
                'span',
                { class: 'text-muted-foreground tabular-nums' },
                `Dibayar ${formatRupiah(item.paidAmount)} · Sisa ${formatRupiah(item.remainingAmount)}`,
              ),
            ]),
          ),
        )
      },
    },
    {
      id: 'totalAmount',
      accessorKey: 'totalAmount',
      header: 'Total',
      meta: {
        align: 'right',
        sortable: true,
        mobileLabel: 'Total',
        mobileValue: (row) => formatRupiah(row.totalAmount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.totalAmount),
        ),
    },
    {
      id: 'paidAmount',
      accessorKey: 'paidAmount',
      header: 'Dibayar',
      meta: {
        align: 'right',
        mobileLabel: 'Dibayar',
        mobileValue: (row) => formatRupiah(row.paidAmount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.paidAmount),
        ),
    },
    {
      id: 'remainingAmount',
      accessorKey: 'remainingAmount',
      header: 'Sisa Tagihan',
      meta: {
        align: 'right',
        mobileLabel: 'Sisa Tagihan',
        mobileValue: (row) => formatRupiah(row.remainingAmount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-semibold tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.remainingAmount),
        ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row) => BILL_STATUS_LABELS[row.status],
      },
      cell: ({ row }) => renderBillStatusBadge(row.original),
    },
    {
      id: 'actions',
      header: 'Rincian',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) =>
        h(
          Button,
          {
            type: 'button',
            variant: 'ghost',
            size: 'sm',
            'data-testid': `my-bill-detail-button-${row.original.id}`,
            onClick: () => options.onView(row.original),
          },
          () => [h(Eye, { 'aria-hidden': 'true' }), 'Detail'],
        ),
    },
  ]
}

function renderPaymentStatusBadge(row: StudentPaymentItem) {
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

export function createMyPaymentColumns(options: {
  onPrintReceipt: (row: StudentPaymentItem) => void
}): TableColumn<StudentPaymentItem>[] {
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
      header: 'Tanggal Bayar',
      meta: {
        sortable: true,
        mobileLabel: 'Tanggal Bayar',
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
      header: 'Total Dibayar',
      meta: {
        align: 'right',
        sortable: true,
        mobileLabel: 'Total Dibayar',
        mobileValue: (row) => formatRupiah(row.totalAmount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-semibold tabular-nums whitespace-nowrap' },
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
      cell: ({ row }) => renderPaymentStatusBadge(row.original),
    },
    {
      id: 'actions',
      header: 'Kuitansi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) =>
        h(
          Button,
          {
            type: 'button',
            variant: 'outline',
            size: 'sm',
            'data-testid': `my-payment-receipt-button-${row.original.id}`,
            onClick: () => options.onPrintReceipt(row.original),
          },
          () => [h(Printer, { 'aria-hidden': 'true' }), 'Cetak Kuitansi'],
        ),
    },
  ]
}

function renderSavingsStatusBadge(row: StudentSavingsTransactionItem) {
  const badge = h(
    Badge,
    { variant: SAVINGS_TX_STATUS_VARIANTS[row.status] },
    () => SAVINGS_TX_STATUS_LABELS[row.status],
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

export function createMySavingsColumns(): TableColumn<StudentSavingsTransactionItem>[] {
  return [
    {
      id: 'slipNumber',
      accessorKey: 'slipNumber',
      header: 'No. Slip',
      meta: {
        strong: true,
        mobile: 'title',
        sortable: true,
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.slipNumber),
    },
    {
      id: 'transactionDate',
      accessorKey: 'transactionDate',
      header: 'Tanggal',
      meta: {
        sortable: true,
        mobileLabel: 'Tanggal',
        mobileValue: (row) => formatAccountingDate(row.transactionDate),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatAccountingDate(row.original.transactionDate),
        ),
    },
    {
      id: 'type',
      accessorKey: 'type',
      header: 'Jenis',
      meta: {
        align: 'center',
        mobileLabel: 'Jenis',
        mobileValue: (row) => SAVINGS_TX_TYPE_LABELS[row.type],
      },
      cell: ({ row }) =>
        h(
          Badge,
          { variant: SAVINGS_TX_TYPE_VARIANTS[row.original.type] },
          () => SAVINGS_TX_TYPE_LABELS[row.original.type],
        ),
    },
    {
      id: 'amount',
      accessorKey: 'amount',
      header: 'Nominal',
      meta: {
        align: 'right',
        sortable: true,
        mobileLabel: 'Nominal',
        mobileValue: (row) => formatRupiah(row.amount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.amount),
        ),
    },
    {
      id: 'balanceAfter',
      accessorKey: 'balanceAfter',
      header: 'Saldo Akhir',
      meta: {
        align: 'right',
        mobileLabel: 'Saldo Akhir',
        mobileValue: (row) => formatRupiah(row.balanceAfter),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-semibold tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.balanceAfter),
        ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row) => SAVINGS_TX_STATUS_LABELS[row.status],
      },
      cell: ({ row }) => renderSavingsStatusBadge(row.original),
    },
    {
      id: 'note',
      accessorKey: 'note',
      header: 'Keterangan',
      meta: {
        mobileLabel: 'Keterangan',
        mobileValue: (row) => row.note ?? '-',
      },
      cell: ({ row }) => row.original.note ?? '-',
    },
  ]
}
