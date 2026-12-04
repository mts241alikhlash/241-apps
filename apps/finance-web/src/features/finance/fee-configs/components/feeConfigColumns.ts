import { h } from 'vue'
import { Power } from '@lucide/vue'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import { BILLING_CYCLE_LABELS } from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  AccountItem,
  FeePackageItem,
  FeeTypeItem,
  FundItem,
  StudentFeeConcessionItem,
  TableColumn,
} from '../../shared/types'
import type { PayerLookupDisplay } from '../composables/useFeeConfigs'

export function sumFeePackageAmount(pkg: FeePackageItem): number {
  return pkg.items.reduce((acc, item) => acc + item.amount, 0)
}

export function createFeeTypeColumns(options: {
  fundsById: ReadonlyMap<string, FundItem>
  accountsById: ReadonlyMap<string, AccountItem>
  canManage: boolean
  onEdit: (row: FeeTypeItem) => void
  onToggleStatus: (row: FeeTypeItem) => void
}): TableColumn<FeeTypeItem>[] {
  return [
    {
      accessorKey: 'code',
      header: 'Kode',
      meta: { mobileLabel: 'Kode' },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.code),
    },
    {
      accessorKey: 'name',
      header: 'Nama Jenis Biaya',
      meta: { strong: true, mobile: 'title' },
      cell: ({ row }) => row.original.name,
    },
    {
      id: 'fundId',
      accessorFn: (row) =>
        options.fundsById.get(row.fundId)?.name ?? row.fundId,
      header: 'Pos Dana',
      meta: {
        mobileLabel: 'Pos Dana',
        mobileValue: (row) =>
          options.fundsById.get(row.fundId)?.name ?? row.fundId,
      },
      cell: ({ row }) =>
        options.fundsById.get(row.original.fundId)?.name ?? row.original.fundId,
    },
    {
      accessorKey: 'billingCycle',
      header: 'Siklus',
      meta: {
        align: 'center',
        mobileLabel: 'Siklus',
        mobileValue: (row) => BILLING_CYCLE_LABELS[row.billingCycle],
      },
      cell: ({ row }) => BILLING_CYCLE_LABELS[row.original.billingCycle],
    },
    {
      id: 'coaMapping',
      accessorFn: (row) =>
        options.accountsById.get(row.revenueCoaId)?.code ?? row.revenueCoaId,
      header: 'COA Piutang / Pendapatan',
      meta: {
        mobileLabel: 'Akun COA',
        mobileValue: (row) =>
          `${options.accountsById.get(row.receivableCoaId)?.code ?? '-'} / ${options.accountsById.get(row.revenueCoaId)?.code ?? '-'}`,
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums' },
          `${options.accountsById.get(row.original.receivableCoaId)?.code ?? '-'} / ${options.accountsById.get(row.original.revenueCoaId)?.code ?? '-'}`,
        ),
    },
    {
      accessorKey: 'defaultAmount',
      header: 'Tarif Default',
      meta: {
        align: 'right',
        mobileLabel: 'Tarif Default',
        mobileValue: (row) => formatRupiah(row.defaultAmount),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums whitespace-nowrap' },
          formatRupiah(row.original.defaultAmount),
        ),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row) => (row.isActive ? 'Aktif' : 'Nonaktif'),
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
          'data-fee-type-id': row.original.id,
          editLabel: 'Ubah',
          hideEdit: !options.canManage,
          hideDelete: true,
          items: options.canManage
            ? [
                {
                  label: row.original.isActive ? 'Nonaktifkan' : 'Aktifkan',
                  icon: Power,
                  onClick: () => options.onToggleStatus(row.original),
                },
              ]
            : [],
          onEdit: () => options.onEdit(row.original),
        }),
    },
  ]
}

export function createFeePackageColumns(options: {
  canManage: boolean
  onEdit: (row: FeePackageItem) => void
  onToggleStatus: (row: FeePackageItem) => void
}): TableColumn<FeePackageItem>[] {
  return [
    {
      accessorKey: 'code',
      header: 'Kode',
      meta: { mobileLabel: 'Kode' },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.code),
    },
    {
      accessorKey: 'name',
      header: 'Nama Paket',
      meta: { strong: true, mobile: 'title' },
      cell: ({ row }) => row.original.name,
    },
    {
      accessorKey: 'maxInstallmentSemesters',
      header: 'Maks. Cicilan',
      meta: {
        align: 'center',
        mobileLabel: 'Maks. Cicilan',
        mobileValue: (row) => `${row.maxInstallmentSemesters} semester`,
      },
      cell: ({ row }) => `${row.original.maxInstallmentSemesters} semester`,
    },
    {
      id: 'itemCount',
      accessorFn: (row) => row.items.length,
      header: 'Komponen',
      meta: {
        align: 'center',
        mobileLabel: 'Komponen',
        mobileValue: (row) => `${row.items.length} item`,
      },
      cell: ({ row }) => `${row.original.items.length} item`,
    },
    {
      id: 'totalAmount',
      accessorFn: (row) => sumFeePackageAmount(row),
      header: 'Total Paket',
      meta: {
        align: 'right',
        mobileLabel: 'Total Paket',
        mobileValue: (row) => formatRupiah(sumFeePackageAmount(row)),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums whitespace-nowrap' },
          formatRupiah(sumFeePackageAmount(row.original)),
        ),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row) => (row.isActive ? 'Aktif' : 'Nonaktif'),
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
          'data-fee-package-id': row.original.id,
          editLabel: 'Ubah',
          hideEdit: !options.canManage,
          hideDelete: true,
          items: options.canManage
            ? [
                {
                  label: row.original.isActive ? 'Nonaktifkan' : 'Aktifkan',
                  icon: Power,
                  onClick: () => options.onToggleStatus(row.original),
                },
              ]
            : [],
          onEdit: () => options.onEdit(row.original),
        }),
    },
  ]
}

export function createConcessionColumns(options: {
  payersByUserId: ReadonlyMap<string, PayerLookupDisplay>
  feeTypesById: ReadonlyMap<string, FeeTypeItem>
  canManage: boolean
  onEdit: (row: StudentFeeConcessionItem) => void
  onToggleStatus: (row: StudentFeeConcessionItem) => void
}): TableColumn<StudentFeeConcessionItem>[] {
  return [
    {
      id: 'payerName',
      accessorFn: (row) =>
        options.payersByUserId.get(row.userId)?.name ?? row.userId,
      header: 'Santri / Pendaftar',
      meta: { strong: true, mobile: 'title' },
      cell: ({ row }) => {
        const payer = options.payersByUserId.get(row.original.userId)
        if (!payer) return row.original.userId
        return h('div', { class: 'flex flex-col' }, [
          h('span', payer.name),
          h(
            'span',
            { class: 'text-control text-muted-foreground tabular-nums' },
            payer.code,
          ),
        ])
      },
    },
    {
      id: 'feeTypeId',
      accessorFn: (row) =>
        options.feeTypesById.get(row.feeTypeId)?.name ?? row.feeTypeId,
      header: 'Jenis Biaya',
      meta: {
        mobileLabel: 'Jenis Biaya',
        mobileValue: (row) =>
          options.feeTypesById.get(row.feeTypeId)?.name ?? row.feeTypeId,
      },
      cell: ({ row }) =>
        options.feeTypesById.get(row.original.feeTypeId)?.name ??
        row.original.feeTypeId,
    },
    {
      accessorKey: 'discountValue',
      header: 'Potongan',
      meta: {
        align: 'right',
        mobileLabel: 'Potongan',
        mobileValue: (row) =>
          row.discountType === 'PERCENTAGE'
            ? `${row.discountValue}%`
            : formatRupiah(row.discountValue),
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-medium tabular-nums whitespace-nowrap' },
          row.original.discountType === 'PERCENTAGE'
            ? `${row.original.discountValue}%`
            : formatRupiah(row.original.discountValue),
        ),
    },
    {
      accessorKey: 'effectiveFrom',
      header: 'Masa Berlaku',
      meta: {
        mobileLabel: 'Masa Berlaku',
        mobileValue: (row) =>
          `${formatAccountingDate(row.effectiveFrom)} s.d. ${row.effectiveTo ? formatAccountingDate(row.effectiveTo) : 'Seterusnya'}`,
      },
      cell: ({ row }) =>
        h(
          'span',
          { class: 'tabular-nums whitespace-nowrap' },
          `${formatAccountingDate(row.original.effectiveFrom)} s.d. ${
            row.original.effectiveTo
              ? formatAccountingDate(row.original.effectiveTo)
              : 'Seterusnya'
          }`,
        ),
    },
    {
      accessorKey: 'reason',
      header: 'Alasan',
      meta: { truncate: true, mobileLabel: 'Alasan' },
      cell: ({ row }) => row.original.reason,
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row) => (row.isActive ? 'Aktif' : 'Nonaktif'),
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
          'data-concession-id': row.original.id,
          editLabel: 'Ubah',
          hideEdit: !options.canManage,
          hideDelete: true,
          items: options.canManage
            ? [
                {
                  label: row.original.isActive ? 'Nonaktifkan' : 'Aktifkan',
                  icon: Power,
                  onClick: () => options.onToggleStatus(row.original),
                },
              ]
            : [],
          onEdit: () => options.onEdit(row.original),
        }),
    },
  ]
}
