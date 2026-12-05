<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { RefreshCw } from '@lucide/vue'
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
import {
  BILL_STATUS_LABELS,
  BILL_STATUS_VARIANTS,
  PAYER_KIND_LABELS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type { StudentBillsReportQuery } from '../../shared/types'
import { reportsService } from '../services/reportsService'

const props = defineProps<{
  open: boolean
  userId: string | null
  filters?: StudentBillsReportQuery
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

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
        class="justify-end"
      >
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
