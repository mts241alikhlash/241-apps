<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { CreditCard, MessageCircle, Printer, RefreshCw } from '@lucide/vue'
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { usePrintReport } from '../../shared/composables/usePrintReport'
import {
  BILL_STATUS_LABELS,
  BILL_STATUS_VARIANTS,
  PAYER_KIND_LABELS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  StudentBillItem,
  StudentBillsReportQuery,
} from '../../shared/types'
import { buildArrearsWhatsAppUrl } from '../../shared/whatsapp'
import { reportsService } from '../services/reportsService'
import { buildStudentMonthlyMatrix } from '../utils/billingRecap'

const props = defineProps<{
  open: boolean
  userId: string | null
  filters?: StudentBillsReportQuery
  canPay?: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  pay: [
    payload: { payerUserId: string; payerKind: StudentBillItem['payerKind'] },
  ]
}>()

const { printReport } = usePrintReport()

const detailQuery = useQuery({
  queryKey: [
    'finance',
    'reports',
    'student-bills',
    computed(() => props.userId),
    computed(() => props.filters),
  ],
  queryFn: () => reportsService.getStudentBills(props.userId!, props.filters),
  enabled: computed(() => props.open && Boolean(props.userId)),
})

const detail = computed(() => detailQuery.data.value ?? null)

const monthlyMatrix = computed(() =>
  buildStudentMonthlyMatrix((detail.value?.bills ?? []).map((e) => e.bill)),
)

const whatsappUrl = computed(() => {
  if (!detail.value || detail.value.summary.totalRemaining <= 0) return null
  const openBills = detail.value.bills.filter(
    (entry) => entry.remainingAmount > 0 && entry.bill.status !== 'VOIDED',
  )
  return buildArrearsWhatsAppUrl({
    payerName: detail.value.payerInfo.name,
    payerCode: detail.value.payerInfo.payerCode,
    groupLabel:
      detail.value.payerInfo.gradeName ?? detail.value.payerInfo.waveName,
    openBillCount: openBills.length,
    overdueAmount: detail.value.summary.overdueAmount,
    totalRemaining: detail.value.summary.totalRemaining,
    items: openBills.map((entry) => ({
      label: entry.bill.billNumber,
      remainingAmount: entry.remainingAmount,
    })),
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="student-bills-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          Buku Pembantu Piutang{{ detail ? `: ${detail.payerInfo.name}` : '' }}
        </DialogTitle>
        <DialogDescription>
          Rincian seluruh tagihan dan status pembayaran pembayar yang dipilih.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div
          v-if="detailQuery.isPending.value"
          class="space-y-3"
        >
          <Skeleton class="h-16 w-full" />
          <Skeleton class="h-40 w-full" />
        </div>

        <Alert
          v-else-if="detailQuery.isError.value || !detail"
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat rincian tagihan pembayar</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span>Terjadi gangguan saat mengambil buku pembantu piutang.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void detailQuery.refetch()"
            >
              <RefreshCw aria-hidden="true" />
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>

        <template v-else>
          <dl
            class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Pembayar</dt>
              <dd class="font-medium">
                {{ detail.payerInfo.name }} ({{ detail.payerInfo.payerCode }}) ·
                {{ PAYER_KIND_LABELS[detail.payerInfo.payerKind] }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Tagihan</dt>
              <dd class="font-medium tabular-nums">
                {{ formatRupiah(detail.summary.totalBilled) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Dibayar</dt>
              <dd class="font-medium text-success tabular-nums">
                {{ formatRupiah(detail.summary.totalPaid) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Cicilan Berjalan
              </dt>
              <dd class="font-medium tabular-nums">
                {{ formatRupiah(detail.summary.runningInstallmentRemaining) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Menunggak</dt>
              <dd
                class="font-semibold tabular-nums"
                :class="
                  detail.summary.overdueAmount > 0
                    ? 'text-destructive'
                    : 'text-foreground'
                "
              >
                {{ formatRupiah(detail.summary.overdueAmount) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Sisa</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(detail.summary.totalRemaining) }}
              </dd>
            </div>
          </dl>

          <div
            v-if="monthlyMatrix.hasMonthlyBills"
            class="space-y-2"
            data-testid="student-monthly-matrix"
          >
            <p class="font-medium text-foreground">
              Kartu Pembayaran Bulanan (Juli – Juni)
            </p>
            <div class="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <div
                v-for="cell in monthlyMatrix.months"
                :key="cell.month"
                class="rounded-md border px-2 py-1.5 text-center"
                :class="
                  cell.status === 'PAID'
                    ? 'border-success/40 bg-success/10'
                    : cell.status === 'PARTIAL'
                      ? 'border-warning/40 bg-warning/10'
                      : cell.status === 'OPEN'
                        ? 'border-destructive/40 bg-destructive/10'
                        : 'bg-muted/20'
                "
              >
                <p class="text-xs font-medium text-foreground">
                  {{ cell.monthLabel.slice(0, 3) }}
                </p>
                <p class="text-xs text-muted-foreground tabular-nums">
                  {{
                    cell.status === 'NONE'
                      ? '-'
                      : cell.status === 'PAID'
                        ? 'Lunas'
                        : formatRupiah(cell.remaining)
                  }}
                </p>
              </div>
            </div>
          </div>

          <Empty
            v-if="detail.bills.length === 0"
            class="border"
          >
            <EmptyHeader>
              <EmptyTitle>Belum ada tagihan</EmptyTitle>
              <EmptyDescription>
                Tidak ada tagihan yang tercatat pada filter saat ini.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>

          <div
            v-else
            class="overflow-x-auto rounded-md border"
          >
            <Table>
              <TableHeader>
                <TableRow class="bg-table-header hover:bg-table-header">
                  <TableHead class="px-3">No. Tagihan</TableHead>
                  <TableHead class="px-3">Terbit</TableHead>
                  <TableHead class="px-3">Jatuh Tempo</TableHead>
                  <TableHead class="px-3 text-right">Total</TableHead>
                  <TableHead class="px-3 text-right">Dibayar</TableHead>
                  <TableHead class="px-3 text-right">Sisa</TableHead>
                  <TableHead class="px-3 text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(entry, index) in detail.bills"
                  :key="entry.bill.id"
                  :class="
                    index % 2 === 0
                      ? 'bg-card hover:bg-table-stripe-hover'
                      : 'bg-table-stripe hover:bg-table-stripe-hover'
                  "
                >
                  <TableCell class="px-3 py-2 font-medium tabular-nums">
                    {{ entry.bill.billNumber }}
                  </TableCell>
                  <TableCell class="px-3 py-2 tabular-nums whitespace-nowrap">
                    {{ formatAccountingDate(entry.bill.issueDate) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 tabular-nums whitespace-nowrap">
                    {{ formatAccountingDate(entry.bill.dueDate) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(entry.bill.totalAmount) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(entry.bill.paidAmount) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(entry.remainingAmount) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-center">
                    <div
                      class="flex flex-wrap items-center justify-center gap-1"
                    >
                      <Badge :variant="BILL_STATUS_VARIANTS[entry.bill.status]">
                        {{ BILL_STATUS_LABELS[entry.bill.status] }}
                      </Badge>
                      <Badge
                        v-if="entry.isOverdue"
                        variant="destructive"
                      >
                        Menunggak
                      </Badge>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <p class="text-control text-muted-foreground tabular-nums">
            Total pembayaran terposting:
            {{ detail.paymentsSummary.postedCount }} kuitansi ({{
              formatRupiah(detail.paymentsSummary.totalPostedAmount)
            }})
          </p>
        </template>
      </DialogBody>

      <DialogFooter
        standard
        class="no-print justify-between"
      >
        <div class="flex flex-wrap items-center gap-2">
          <Button
            v-if="detail"
            type="button"
            variant="outline"
            data-testid="student-bills-print-button"
            @click="printReport"
          >
            <Printer aria-hidden="true" />
            Cetak Kartu
          </Button>
          <Button
            v-if="whatsappUrl"
            as="a"
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            variant="outline"
            data-testid="student-bills-wa-button"
          >
            <MessageCircle aria-hidden="true" />
            Kirim WA
          </Button>
          <Button
            v-if="canPay && detail && detail.summary.totalRemaining > 0"
            type="button"
            data-testid="student-bills-pay-button"
            @click="
              emit('pay', {
                payerUserId: detail.payerInfo.userId,
                payerKind: detail.payerInfo.payerKind,
              })
            "
          >
            <CreditCard aria-hidden="true" />
            Bayar
          </Button>
        </div>
        <Button
          type="button"
          variant="outline"
          @click="emit('update:open', false)"
        >
          Tutup
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
