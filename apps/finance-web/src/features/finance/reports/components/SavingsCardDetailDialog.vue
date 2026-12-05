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
  SAVINGS_TX_STATUS_LABELS,
  SAVINGS_TX_STATUS_VARIANTS,
  SAVINGS_TX_TYPE_LABELS,
  SAVINGS_TX_TYPE_VARIANTS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import { reportsService } from '../services/reportsService'

const props = defineProps<{
  open: boolean
  userId: string | null
  asOfDate?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const cardQuery = useQuery({
  queryKey: [
    'finance',
    'reports',
    'savings-card',
    computed(() => props.userId),
    computed(() => props.asOfDate),
  ],
  queryFn: () =>
    reportsService.getSavingsCard(props.userId!, {
      ...(props.asOfDate && { asOfDate: props.asOfDate }),
    }),
  enabled: computed(() => props.open && Boolean(props.userId)),
})

const card = computed(() => cardQuery.data.value ?? null)
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="savings-card-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          Kartu Tabungan Santri{{
            card?.studentName ? `: ${card.studentName}` : ''
          }}
        </DialogTitle>
        <DialogDescription>
          Mutasi setoran, penarikan, dan saldo tabungan santri per tanggal
          laporan.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div
          v-if="cardQuery.isPending.value"
          class="space-y-3"
        >
          <Skeleton class="h-16 w-full" />
          <Skeleton class="h-40 w-full" />
        </div>

        <Alert
          v-else-if="cardQuery.isError.value || !card"
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat kartu tabungan santri</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span>Terjadi gangguan saat mengambil kartu tabungan santri.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void cardQuery.refetch()"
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
              <dt class="text-control text-muted-foreground">Santri</dt>
              <dd class="font-medium">
                {{ card.studentName ?? card.userId }}
                <span
                  v-if="card.nis"
                  class="tabular-nums"
                >
                  ({{ card.nis }})
                </span>
                <span v-if="card.gradeName"> · {{ card.gradeName }}</span>
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Status</dt>
              <dd>
                <Badge :variant="card.isActive ? 'success' : 'secondary'">
                  {{ card.isActive ? 'Aktif' : 'Nonaktif' }}
                </Badge>
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Total Setoran</dt>
              <dd class="font-medium text-success tabular-nums">
                {{ formatRupiah(card.totalDeposits) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Total Penarikan
              </dt>
              <dd class="font-medium text-destructive tabular-nums">
                {{ formatRupiah(card.totalWithdrawals) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Saldo Akhir</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(card.currentBalance) }}
              </dd>
            </div>
          </dl>

          <Empty
            v-if="card.transactions.length === 0"
            class="border"
          >
            <EmptyHeader>
              <EmptyTitle>Belum ada mutasi tabungan</EmptyTitle>
              <EmptyDescription>
                Belum ada setoran atau penarikan yang tercatat hingga tanggal
                {{ formatAccountingDate(card.asOfDate) }}.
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
                  <TableHead class="px-3">No. Slip</TableHead>
                  <TableHead class="px-3">Tanggal</TableHead>
                  <TableHead class="px-3 text-center">Jenis</TableHead>
                  <TableHead class="px-3 text-right">Nominal</TableHead>
                  <TableHead class="px-3 text-right">Saldo</TableHead>
                  <TableHead class="px-3 text-center">Status</TableHead>
                  <TableHead class="px-3">Keterangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(tx, index) in card.transactions"
                  :key="tx.id"
                  :class="
                    index % 2 === 0
                      ? 'bg-card hover:bg-table-stripe-hover'
                      : 'bg-table-stripe hover:bg-table-stripe-hover'
                  "
                >
                  <TableCell class="px-3 py-2 font-medium tabular-nums">
                    {{ tx.slipNumber }}
                  </TableCell>
                  <TableCell class="px-3 py-2 tabular-nums whitespace-nowrap">
                    {{ formatAccountingDate(tx.transactionDate) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-center">
                    <Badge :variant="SAVINGS_TX_TYPE_VARIANTS[tx.type]">
                      {{ SAVINGS_TX_TYPE_LABELS[tx.type] }}
                    </Badge>
                  </TableCell>
                  <TableCell class="px-3 py-2 text-right tabular-nums">
                    {{ formatRupiah(tx.amount) }}
                  </TableCell>
                  <TableCell
                    class="px-3 py-2 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(tx.balanceAfter) }}
                  </TableCell>
                  <TableCell class="px-3 py-2 text-center">
                    <Badge :variant="SAVINGS_TX_STATUS_VARIANTS[tx.status]">
                      {{ SAVINGS_TX_STATUS_LABELS[tx.status] }}
                    </Badge>
                  </TableCell>
                  <TableCell class="px-3 py-2">
                    {{ tx.note ?? '-' }}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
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
