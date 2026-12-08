import { h } from 'vue'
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
  PAYER_KIND_LABELS,
} from '../../shared/config'
import {
  formatAccountingDate,
  formatMonthLabel,
  formatRupiah,
} from '../../shared/format'
import type { StudentBillItem, TableColumn } from '../../shared/types'

function renderStatusBadge(row: StudentBillItem) {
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

function formatBillPeriod(row: StudentBillItem): string {
  if (row.periodYear && row.periodMonth) {
    return formatMonthLabel(row.periodYear, row.periodMonth)
  }
  if (row.isOpeningBalance) return 'Saldo Awal'
  if (row.feePackageId) return 'Paket PPDB'
  return 'Insidental'
}

export function createBillColumns(options: {
  onView: (row: StudentBillItem) => void
  canPay?: boolean
  onPay?: (row: StudentBillItem) => void
  gradeByUserId?: ReadonlyMap<string, string>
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
      id: 'payerNameSnapshot',
      accessorKey: 'payerNameSnapshot',
      header: 'Pembayar',
      meta: {
        mobileLabel: 'Pembayar',
        mobileValue: (row) =>
          `${row.payerNameSnapshot} (${row.payerCodeSnapshot})`,
      },
      cell: ({ row }) => {
        const gradeName = options.gradeByUserId?.get(row.original.payerUserId)
        const metaParts = [
          row.original.payerCodeSnapshot,
          ...(gradeName ? [gradeName] : []),
          PAYER_KIND_LABELS[row.original.payerKind],
        ]
        return h('div', { class: 'flex flex-col' }, [
          h('span', row.original.payerNameSnapshot),
          h(
            'span',
            { class: 'text-control text-muted-foreground tabular-nums' },
            metaParts.join(' · '),
          ),
        ])
      },
    },
    {
      id: 'period',
      header: 'Periode / Jenis',
      meta: {
        mobileLabel: 'Periode / Jenis',
        mobileValue: formatBillPeriod,
      },
      cell: ({ row }) => formatBillPeriod(row.original),
    },
    {
      id: 'issueDate',
      accessorKey: 'issueDate',
      header: 'Tgl Terbit',
      meta: {
        sortable: true,
        mobileLabel: 'Tgl Terbit',
        mobileValue: (row) => formatAccountingDate(row.issueDate),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          formatAccountingDate(row.original.issueDate),
        ),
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
          { class: 'font-medium tabular-nums whitespace-nowrap' },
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
      cell: ({ row }) => renderStatusBadge(row.original),
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => {
        const payable =
          Boolean(options.canPay && options.onPay) &&
          (row.original.status === 'OPEN' ||
            row.original.status === 'PARTIAL') &&
          row.original.remainingAmount > 0
        return h('div', { class: 'inline-flex items-center gap-1' }, [
          payable
            ? h(
                Button,
                {
                  type: 'button',
                  variant: 'outline',
                  size: 'sm',
                  'data-testid': `bill-pay-button-${row.original.id}`,
                  onClick: (event: Event) => {
                    event.stopPropagation()
                    options.onPay?.(row.original)
                  },
                },
                () => 'Bayar',
              )
            : null,
          h(
            Button,
            {
              type: 'button',
              variant: 'ghost',
              size: 'sm',
              'data-testid': `bill-detail-button-${row.original.id}`,
              onClick: (event: Event) => {
                event.stopPropagation()
                options.onView(row.original)
              },
            },
            () => 'Detail',
          ),
        ])
      },
    },
  ]
}
