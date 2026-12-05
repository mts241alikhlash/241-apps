<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Printer, RefreshCw } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { usePrintReport } from '../composables/usePrintReport'
import {
  BILL_STATUS_LABELS,
  PAYER_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
} from '../config'
import { formatAccountingDate, formatRupiah, todayIsoDate } from '../format'
import type { PaymentReceiptItem } from '../types'

const props = withDefaults(
  defineProps<{
    open: boolean
    paymentId: string | null
    fetchReceipt: (id: string) => Promise<PaymentReceiptItem>
    queryKeyScope?: string
  }>(),
  {
    queryKeyScope: 'payments',
  },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const { printReport } = usePrintReport()

const receiptQuery = useQuery({
  queryKey: [
    'finance',
    computed(() => props.queryKeyScope),
    'receipt',
    computed(() => props.paymentId),
  ],
  queryFn: () => props.fetchReceipt(props.paymentId!),
  enabled: computed(() => props.open && Boolean(props.paymentId)),
})

const receipt = computed(() => receiptQuery.data.value ?? null)

const schoolCodesLine = computed(() => {
  if (!receipt.value) return ''
  const parts: string[] = []
  if (receipt.value.school.nsm) parts.push(`NSM: ${receipt.value.school.nsm}`)
  if (receipt.value.school.npsn)
    parts.push(`NPSN: ${receipt.value.school.npsn}`)
  if (receipt.value.school.phone)
    parts.push(`Telp: ${receipt.value.school.phone}`)
  return parts.join(' | ')
})

const printedDate = computed(() => formatAccountingDate(todayIsoDate()))
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="receipt-print-dialog"
    >
      <DialogHeader
        standard
        class="no-print"
      >
        <DialogTitle>
          Kuitansi Pembayaran{{ receipt ? ` (${receipt.receiptNumber})` : '' }}
        </DialogTitle>
        <DialogDescription>
          Pratinjau dan cetak kuitansi resmi pembayaran tagihan beserta sisa
          saldo tagihan.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div
          v-if="receiptQuery.isPending.value"
          class="space-y-3"
        >
          <Skeleton class="h-16 w-full" />
          <Skeleton class="h-32 w-full" />
        </div>

        <Alert
          v-else-if="receiptQuery.isError.value || !receipt"
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat kuitansi pembayaran</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span>Data kuitansi tidak ditemukan atau gagal diambil.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void receiptQuery.refetch()"
            >
              <RefreshCw aria-hidden="true" />
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>

        <div
          v-else
          class="print-report space-y-4 text-foreground"
          data-testid="receipt-print-sheet"
        >
          <header class="border-b-2 border-foreground pb-2 text-center">
            <p class="text-lg font-semibold uppercase tracking-wide">
              {{ receipt.school.name || 'MTs Persis 241 Al-Ikhlash' }}
            </p>
            <p
              v-if="receipt.school.address"
              class="text-control text-muted-foreground"
            >
              {{ receipt.school.address }}
            </p>
            <p
              v-if="schoolCodesLine"
              class="text-control text-muted-foreground tabular-nums"
            >
              {{ schoolCodesLine }}
            </p>
          </header>

          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 class="text-base font-semibold">KUITANSI PEMBAYARAN</h2>
              <p class="text-control text-muted-foreground tabular-nums">
                No. Kuitansi: {{ receipt.receiptNumber }}
              </p>
            </div>
            <div class="flex flex-col items-end gap-1">
              <Badge :variant="PAYMENT_STATUS_VARIANTS[receipt.status]">
                {{ PAYMENT_STATUS_LABELS[receipt.status] }}
              </Badge>
              <span class="text-control text-muted-foreground tabular-nums">
                Dicetak: {{ printedDate }}
              </span>
            </div>
          </div>

          <Alert
            v-if="receipt.status === 'VOIDED'"
            variant="destructive"
          >
            <AlertDescription>
              Kuitansi ini telah dibatalkan{{
                receipt.voidReason ? `: ${receipt.voidReason}` : '.'
              }}
            </AlertDescription>
          </Alert>

          <dl
            class="grid gap-2 rounded-md border bg-muted/30 p-3 sm:grid-cols-2"
          >
            <div>
              <dt class="text-control text-muted-foreground">Pembayar</dt>
              <dd class="font-medium">
                {{ receipt.payerName || '-' }}
                <span
                  v-if="receipt.payerCode"
                  class="tabular-nums"
                >
                  ({{ receipt.payerCode }})
                </span>
                <span v-if="receipt.payerKind">
                  · {{ PAYER_KIND_LABELS[receipt.payerKind] }}
                </span>
              </dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">
                Tanggal Pembayaran
              </dt>
              <dd class="font-medium tabular-nums">
                {{ formatAccountingDate(receipt.paymentDate) }}
              </dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">
                Akun Kas &amp; Metode
              </dt>
              <dd class="font-medium">
                {{ receipt.cashAccountName ?? receipt.cashAccountId }} ·
                {{ PAYMENT_METHOD_LABELS[receipt.paymentMethod] }}
              </dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">Total Dibayar</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(receipt.totalAmount) }}
              </dd>
            </div>
          </dl>

          <div class="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead class="px-3">No. Tagihan</TableHead>
                  <TableHead class="px-3">Komponen Biaya</TableHead>
                  <TableHead class="px-3 text-right">Nominal Bayar</TableHead>
                  <TableHead class="px-3 text-right">Sisa Item</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(item, index) in receipt.items"
                  :key="`${item.allocationId}-${index}`"
                >
                  <TableCell class="px-3 py-1.5 tabular-nums whitespace-nowrap">
                    {{ item.billNumber }}
                  </TableCell>
                  <TableCell class="px-3 py-1.5">
                    {{ item.description }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-1.5 text-right font-medium tabular-nums"
                  >
                    {{ formatRupiah(item.amount) }}
                  </TableCell>
                  <TableCell class="px-3 py-1.5 text-right tabular-nums">
                    {{ formatRupiah(item.billItemRemainingAmount) }}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell
                    colspan="2"
                    class="px-3 py-1.5 font-semibold"
                  >
                    Total Pembayaran / Total Sisa Tagihan Terkait
                  </TableCell>
                  <TableCell
                    class="px-3 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(receipt.totalAmount) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(receipt.remainingAmount) }}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>

          <div
            v-if="receipt.bills.length > 0"
            class="space-y-1.5"
          >
            <p class="text-control font-medium text-muted-foreground">
              Ringkasan Saldo Tagihan Terkait
            </p>
            <div class="divide-y divide-border rounded-md border">
              <div
                v-for="(bill, index) in receipt.bills"
                :key="`${bill.billId}-${index}`"
                class="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-control"
              >
                <span class="font-medium tabular-nums">
                  {{ bill.billNumber }} ({{ BILL_STATUS_LABELS[bill.status] }})
                </span>
                <span class="tabular-nums">
                  Dibayar {{ formatRupiah(bill.paidAmount) }} · Sisa
                  <span class="font-semibold">{{
                    formatRupiah(bill.remainingAmount)
                  }}</span>
                </span>
              </div>
            </div>
          </div>

          <p
            v-if="receipt.note"
            class="text-control text-muted-foreground"
          >
            Catatan: {{ receipt.note }}
          </p>
        </div>
      </DialogBody>

      <DialogFooter
        standard
        class="no-print justify-between"
      >
        <Button
          type="button"
          variant="outline"
          @click="emit('update:open', false)"
        >
          Tutup
        </Button>
        <Button
          type="button"
          :disabled="!receipt"
          data-testid="print-receipt-button"
          @click="printReport"
        >
          <Printer aria-hidden="true" />
          Cetak
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
