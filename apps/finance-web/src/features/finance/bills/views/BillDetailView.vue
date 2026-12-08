<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CreditCard, SlidersHorizontal, XCircle } from '@lucide/vue'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { BackButton, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import {
  BILL_ADJUSTMENT_KIND_LABELS,
  BILL_STATUS_LABELS,
  BILL_STATUS_VARIANTS,
  PAYER_KIND_LABELS,
} from '../../shared/config'
import {
  extractFinanceError,
  formatAccountingDate,
  formatRupiah,
} from '../../shared/format'
import type {
  AdjustBillPayload,
  BillAdjustmentItem,
  BillLineItem,
  TableColumn,
} from '../../shared/types'
import AdjustBillDialog from '../components/AdjustBillDialog.vue'
import { useBillDetail } from '../composables/useBillDetail'

const route = useRoute()
const router = useRouter()
const { hasPermission } = useAuthSession()

const canCreatePayment = computed(() =>
  hasPermission('finance-payments.create'),
)

const billId = computed(() => String(route.params.id ?? ''))

const {
  canRead,
  canAdjust,
  canVoid,
  bill,
  isPending,
  isError,
  refetch,
  adjustMutation,
  voidMutation,
} = useBillDetail(billId)

useBreadcrumbs(() => {
  if (!bill.value) return undefined
  return [
    { title: 'Tagihan & Tabungan', href: '#' },
    { title: 'Tagihan & Tunggakan', href: '/bills' },
    { title: bill.value.billNumber },
  ]
})

const adjustDialogOpen = ref(false)
const adjustItemId = ref<string | null>(null)
const adjustError = ref<string | null>(null)

const voidDialogOpen = ref(false)
const voidError = ref<string | null>(null)

const hasAdjustableItems = computed(() =>
  (bill.value?.items ?? []).some(
    (item) => !item.isVoided && item.remainingAmount > 0,
  ),
)

const canPayBill = computed(
  () =>
    canCreatePayment.value &&
    bill.value !== null &&
    (bill.value.status === 'OPEN' || bill.value.status === 'PARTIAL') &&
    bill.value.remainingAmount > 0,
)

function goPayBill() {
  if (!bill.value) return
  void router.push({
    name: 'finance-payments-new',
    query: {
      payerUserId: bill.value.payerUserId,
      payerKind: bill.value.payerKind,
    },
  })
}

const canShowAdjustAction = computed(
  () =>
    canAdjust.value &&
    bill.value !== null &&
    bill.value.status !== 'VOIDED' &&
    hasAdjustableItems.value,
)

const canVoidBill = computed(
  () =>
    canVoid.value &&
    bill.value !== null &&
    bill.value.status !== 'VOIDED' &&
    bill.value.paidAmount === 0,
)

const billTypeLabel = computed(() => {
  if (!bill.value) return '-'
  if (bill.value.isOpeningBalance) return 'Saldo Awal Piutang'
  if (bill.value.feePackageId) {
    return bill.value.maxInstallmentSemesters
      ? `Paket PPDB (Maks. ${bill.value.maxInstallmentSemesters} semester)`
      : 'Paket PPDB'
  }
  return 'Tagihan Reguler'
})

const itemsById = computed(
  () => new Map((bill.value?.items ?? []).map((item) => [item.id, item])),
)

function openAdjust(itemId?: string) {
  adjustItemId.value = itemId ?? null
  adjustError.value = null
  adjustDialogOpen.value = true
}

function openVoid() {
  voidError.value = null
  voidDialogOpen.value = true
}

async function handleAdjust(payload: AdjustBillPayload) {
  if (!bill.value) return
  adjustError.value = null
  try {
    await adjustMutation.mutateAsync({ id: bill.value.id, payload })
    adjustDialogOpen.value = false
  } catch (error: unknown) {
    adjustError.value = extractFinanceError(
      error,
      'Gagal menyimpan koreksi tagihan.',
    )
  }
}

async function handleVoid(payload: {
  voidReason: string
  reversalDate?: string
}) {
  if (!bill.value) return
  voidError.value = null
  try {
    await voidMutation.mutateAsync({ id: bill.value.id, payload })
    voidDialogOpen.value = false
  } catch (error: unknown) {
    voidError.value = extractFinanceError(error, 'Gagal membatalkan tagihan.')
  }
}

const itemColumns = computed<TableColumn<BillLineItem>[]>(() => [
  {
    accessorKey: 'description',
    header: 'Komponen Biaya',
    meta: { strong: true, mobile: 'title' },
    cell: ({ row }) => row.original.description,
  },
  {
    accessorKey: 'amount',
    header: 'Nominal',
    meta: {
      align: 'right',
      mobileLabel: 'Nominal',
      mobileValue: (row) => formatRupiah(row.amount),
    },
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums' }, formatRupiah(row.original.amount)),
  },
  {
    accessorKey: 'waivedAmount',
    header: 'Potongan',
    meta: {
      align: 'right',
      mobileLabel: 'Potongan',
      mobileValue: (row) => formatRupiah(row.waivedAmount),
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'tabular-nums' },
        formatRupiah(row.original.waivedAmount),
      ),
  },
  {
    accessorKey: 'writtenOffAmount',
    header: 'Hapus Buku',
    meta: {
      align: 'right',
      mobileLabel: 'Hapus Buku',
      mobileValue: (row) => formatRupiah(row.writtenOffAmount),
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'tabular-nums' },
        formatRupiah(row.original.writtenOffAmount),
      ),
  },
  {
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
        { class: 'tabular-nums' },
        formatRupiah(row.original.paidAmount),
      ),
  },
  {
    accessorKey: 'remainingAmount',
    header: 'Sisa',
    meta: {
      align: 'right',
      mobileLabel: 'Sisa',
      mobileValue: (row) => formatRupiah(row.remainingAmount),
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'font-medium tabular-nums' },
        formatRupiah(row.original.remainingAmount),
      ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) => {
      const item = row.original
      const adjustable =
        canAdjust.value &&
        bill.value?.status !== 'VOIDED' &&
        !item.isVoided &&
        item.remainingAmount > 0
      if (!adjustable) return '-'
      return h(
        Button,
        {
          type: 'button',
          variant: 'outline',
          size: 'xs',
          onClick: () => openAdjust(item.id),
        },
        () => 'Koreksi',
      )
    },
  },
])

const adjustmentColumns = computed<TableColumn<BillAdjustmentItem>[]>(() => [
  {
    accessorKey: 'createdAt',
    header: 'Tanggal',
    meta: {
      mobileLabel: 'Tanggal',
      mobileValue: (row) => formatAccountingDate(row.createdAt),
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'tabular-nums whitespace-nowrap' },
        formatAccountingDate(row.original.createdAt),
      ),
  },
  {
    accessorKey: 'kind',
    header: 'Jenis Koreksi',
    meta: {
      strong: true,
      mobile: 'title',
      mobileValue: (row) => BILL_ADJUSTMENT_KIND_LABELS[row.kind],
    },
    cell: ({ row }) => BILL_ADJUSTMENT_KIND_LABELS[row.original.kind],
  },
  {
    id: 'billItemId',
    accessorFn: (row) =>
      itemsById.value.get(row.billItemId)?.description ?? row.billItemId,
    header: 'Komponen',
    meta: {
      mobileLabel: 'Komponen',
      mobileValue: (row) =>
        itemsById.value.get(row.billItemId)?.description ?? row.billItemId,
    },
    cell: ({ row }) =>
      itemsById.value.get(row.original.billItemId)?.description ??
      row.original.billItemId,
  },
  {
    accessorKey: 'amount',
    header: 'Nominal',
    meta: {
      align: 'right',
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
    accessorKey: 'reason',
    header: 'Alasan',
    meta: { mobileLabel: 'Alasan' },
    cell: ({ row }) => row.original.reason,
  },
])
</script>

<template>
  <div
    class="flex min-h-0 flex-1 flex-col"
    data-testid="bill-detail-view"
  >
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            label="Kembali ke tagihan"
            @click="void router.push('/bills')"
          />
          <CardTitle size="lg">
            Detail Tagihan{{ bill ? ` ${bill.billNumber}` : '' }}
          </CardTitle>
        </div>

        <div
          v-if="bill"
          class="flex shrink-0 flex-wrap items-center gap-2"
        >
          <Button
            v-if="canPayBill"
            type="button"
            data-testid="pay-bill-button"
            @click="goPayBill"
          >
            <CreditCard aria-hidden="true" />
            Bayar Tagihan
          </Button>
          <Button
            v-if="canShowAdjustAction"
            type="button"
            variant="outline"
            data-testid="open-adjust-bill-button"
            @click="openAdjust()"
          >
            <SlidersHorizontal aria-hidden="true" />
            Koreksi (Potongan / Hapus Buku)
          </Button>
          <Button
            v-if="canVoid && bill.status !== 'VOIDED'"
            type="button"
            variant="destructive"
            :disabled="!canVoidBill"
            data-testid="open-void-bill-button"
            @click="openVoid"
          >
            <XCircle aria-hidden="true" />
            Batalkan Tagihan
          </Button>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="!canRead"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Akses detail tagihan ditolak</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span
              >Anda memerlukan izin finance-bills.read untuk melihat detail
              tagihan.</span
            >
            <Button
              type="button"
              variant="outline"
              @click="void router.push('/bills')"
            >
              Kembali ke Tagihan
            </Button>
          </AlertDescription>
        </Alert>

        <div
          v-else-if="isPending"
          class="shrink-0 space-y-3"
        >
          <Skeleton class="h-20 w-full" />
          <Skeleton class="h-48 w-full" />
        </div>

        <Alert
          v-else-if="isError || !bill"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat detail tagihan</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span>Data tagihan tidak ditemukan atau gagal diambil.</span>
            <div class="flex gap-2">
              <Button
                type="button"
                variant="outline"
                @click="void router.push('/bills')"
              >
                Kembali ke Tagihan
              </Button>
              <Button
                type="button"
                variant="outline"
                @click="() => void refetch()"
              >
                Muat Ulang
              </Button>
            </div>
          </AlertDescription>
        </Alert>

        <template v-else>
          <dl
            data-testid="bill-summary"
            class="flex shrink-0 flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">No. Tagihan</dt>
              <dd class="font-medium tabular-nums">{{ bill.billNumber }}</dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Pembayar</dt>
              <dd class="font-medium">
                {{ bill.payerNameSnapshot }} ({{ bill.payerCodeSnapshot }}) ·
                {{ PAYER_KIND_LABELS[bill.payerKind] }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Jenis</dt>
              <dd class="font-medium">{{ billTypeLabel }}</dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Terbit / Jatuh Tempo
              </dt>
              <dd class="font-medium tabular-nums">
                {{ formatAccountingDate(bill.issueDate) }} /
                {{ formatAccountingDate(bill.dueDate) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Tagihan</dt>
              <dd class="font-medium tabular-nums">
                {{ formatRupiah(bill.totalAmount) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Dibayar</dt>
              <dd class="font-medium tabular-nums">
                {{ formatRupiah(bill.paidAmount) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Sisa Tagihan</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(bill.remainingAmount) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Status</dt>
              <dd>
                <Badge :variant="BILL_STATUS_VARIANTS[bill.status]">
                  {{ BILL_STATUS_LABELS[bill.status] }}
                </Badge>
              </dd>
            </div>
          </dl>

          <p
            v-if="canVoid && bill.status !== 'VOIDED' && bill.paidAmount > 0"
            class="shrink-0 text-control text-muted-foreground"
            data-testid="void-bill-blocked-hint"
          >
            Tagihan tidak dapat dibatalkan karena sudah memiliki pembayaran.
          </p>

          <Alert
            v-if="bill.voidReason"
            variant="destructive"
            class="shrink-0"
          >
            <AlertDescription>
              Alasan Pembatalan: {{ bill.voidReason }}
            </AlertDescription>
          </Alert>

          <Alert
            v-if="bill.note"
            class="shrink-0"
          >
            <AlertDescription>Catatan: {{ bill.note }}</AlertDescription>
          </Alert>

          <Card
            gap="none"
            class="shrink-0"
            data-testid="bill-items-section"
          >
            <CardHeader standard>
              <CardTitle size="md">Rincian Komponen Tagihan</CardTitle>
            </CardHeader>
            <CardContent variant="standard">
              <DataTable
                mobile="cards"
                :columns="itemColumns"
                :data="bill.items"
                hide-pagination
                hide-per-page
                item-label="komponen tagihan"
              >
                <template #empty>
                  <DataTableEmpty message="Tidak ada item pada tagihan ini." />
                </template>
              </DataTable>
            </CardContent>
          </Card>

          <Card
            gap="none"
            class="shrink-0"
            data-testid="bill-adjustments-section"
          >
            <CardHeader standard>
              <CardTitle size="md">Riwayat Potongan &amp; Hapus Buku</CardTitle>
            </CardHeader>
            <CardContent variant="standard">
              <DataTable
                mobile="cards"
                :columns="adjustmentColumns"
                :data="bill.adjustments"
                hide-pagination
                hide-per-page
                item-label="koreksi tagihan"
              >
                <template #empty>
                  <DataTableEmpty
                    message="Belum ada riwayat potongan atau hapus buku pada tagihan ini."
                  />
                </template>
              </DataTable>
            </CardContent>
          </Card>
        </template>
      </CardContent>
      <CardFooter plain />
    </Card>

    <template v-if="canRead && !isPending && !isError && bill">
      <AdjustBillDialog
        v-model:open="adjustDialogOpen"
        :items="bill.items"
        :initial-item-id="adjustItemId"
        :submitting="adjustMutation.isPending.value"
        :error-message="adjustError"
        @submit="handleAdjust"
      />

      <VoidReasonDialog
        v-model:open="voidDialogOpen"
        title="Batalkan Tagihan"
        confirm-label="Batalkan Tagihan"
        :document-number="bill.billNumber"
        :submitting="voidMutation.isPending.value"
        :error-message="voidError"
        @submit="handleVoid"
      />
    </template>
  </div>
</template>
