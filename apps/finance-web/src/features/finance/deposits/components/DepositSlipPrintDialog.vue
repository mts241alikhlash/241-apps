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
import { usePrintReport } from '../../shared/composables/usePrintReport'
import {
  CASHIER_DEPOSIT_SOURCE_SHORT_LABELS,
  CASHIER_DEPOSIT_SOURCE_VARIANTS,
  CASHIER_DEPOSIT_STATUS_LABELS,
  CASHIER_DEPOSIT_STATUS_VARIANTS,
} from '../../shared/config'
import {
  formatAccountingDate,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import { depositsService } from '../services/depositsService'

const props = defineProps<{
  open: boolean
  depositId: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const { printReport } = usePrintReport()

const detailQuery = useQuery({
  queryKey: ['finance', 'deposits', 'detail', computed(() => props.depositId)],
  queryFn: () => depositsService.getById(props.depositId!),
  enabled: computed(() => props.open && Boolean(props.depositId)),
})

const detail = computed(() => detailQuery.data.value ?? null)

const sourceSubtotals = computed(() => {
  const items = detail.value?.deposit.items ?? []
  let billPayment = 0
  let savingsDeposit = 0
  let cashInflow = 0
  for (const item of items) {
    if (item.sourceType === 'BILL_PAYMENT') billPayment += item.amount
    else if (item.sourceType === 'SAVINGS_DEPOSIT')
      savingsDeposit += item.amount
    else cashInflow += item.amount
  }
  return { billPayment, savingsDeposit, cashInflow }
})

const schoolCodesLine = computed(() => {
  if (!detail.value) return ''
  const parts: string[] = []
  if (detail.value.school.nsm) parts.push(`NSM: ${detail.value.school.nsm}`)
  if (detail.value.school.npsn) parts.push(`NPSN: ${detail.value.school.npsn}`)
  if (detail.value.school.phone) {
    parts.push(`Telp: ${detail.value.school.phone}`)
  }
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
      data-testid="deposit-slip-print-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader
        standard
        class="no-print"
      >
        <DialogTitle>
          Pengantar Setoran Kasir{{
            detail ? ` (${detail.deposit.depositNumber})` : ''
          }}
        </DialogTitle>
        <DialogDescription>
          Berita acara penyerahan uang tunai dari staf TU Keuangan ke Bendahara.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div
          v-if="detailQuery.isPending.value"
          class="space-y-3"
        >
          <Skeleton class="h-16 w-full" />
          <Skeleton class="h-32 w-full" />
        </div>

        <Alert
          v-else-if="detailQuery.isError.value || !detail"
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat data setoran</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>Data setoran kasir tidak ditemukan atau gagal diambil.</span>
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

        <div
          v-else
          class="print-report space-y-4 text-foreground"
          data-testid="deposit-slip-print-sheet"
        >
          <header class="border-b-2 border-foreground pb-2 text-center">
            <p class="text-lg font-semibold uppercase tracking-wide">
              {{ detail.school.name || 'MTs Persis 241 Al-Ikhlash' }}
            </p>
            <p
              v-if="detail.school.address"
              class="text-control text-muted-foreground"
            >
              {{ detail.school.address }}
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
              <h2 class="text-base font-semibold">
                BERITA ACARA / PENGANTAR SETORAN KASIR
              </h2>
              <p class="text-control text-muted-foreground tabular-nums">
                No. Setoran: {{ detail.deposit.depositNumber }}
              </p>
            </div>
            <div class="flex flex-col items-end gap-1">
              <Badge
                :variant="
                  CASHIER_DEPOSIT_STATUS_VARIANTS[detail.deposit.status]
                "
              >
                {{ CASHIER_DEPOSIT_STATUS_LABELS[detail.deposit.status] }}
              </Badge>
              <span class="text-control text-muted-foreground tabular-nums">
                Dicetak: {{ printedDate }}
              </span>
            </div>
          </div>

          <dl
            class="grid gap-2 rounded-md border bg-muted/30 p-3 sm:grid-cols-3"
          >
            <div>
              <dt class="text-xs text-muted-foreground">Tanggal Setor</dt>
              <dd class="text-control font-medium tabular-nums">
                {{ formatAccountingDate(detail.deposit.depositDate) }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Jumlah Dokumen</dt>
              <dd class="text-control font-medium tabular-nums">
                {{ detail.deposit.items.length }} dokumen tunai
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Total Setoran Tunai</dt>
              <dd class="text-control font-semibold tabular-nums">
                {{ formatRupiah(detail.deposit.totalAmount) }}
              </dd>
            </div>
          </dl>

          <div class="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead class="px-3">No.</TableHead>
                  <TableHead class="px-3">Sumber</TableHead>
                  <TableHead class="px-3">No. Dokumen</TableHead>
                  <TableHead class="px-3">Tanggal</TableHead>
                  <TableHead class="px-3">Pembayar / Keterangan</TableHead>
                  <TableHead class="px-3 text-right">Nominal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="(item, index) in detail.deposit.items"
                  :key="item.id"
                >
                  <TableCell class="px-3 py-1.5 tabular-nums">
                    {{ index + 1 }}
                  </TableCell>
                  <TableCell class="px-3 py-1.5 whitespace-nowrap">
                    <Badge
                      :variant="
                        CASHIER_DEPOSIT_SOURCE_VARIANTS[item.sourceType]
                      "
                    >
                      {{ CASHIER_DEPOSIT_SOURCE_SHORT_LABELS[item.sourceType] }}
                    </Badge>
                  </TableCell>
                  <TableCell
                    class="px-3 py-1.5 font-medium tabular-nums whitespace-nowrap"
                  >
                    {{ item.documentNumber }}
                    <Badge
                      v-if="item.sourceStatus === 'VOIDED'"
                      variant="destructive"
                      class="ml-1"
                    >
                      Dibatalkan
                    </Badge>
                  </TableCell>
                  <TableCell class="px-3 py-1.5 tabular-nums whitespace-nowrap">
                    {{ formatAccountingDate(item.transactionDate) }}
                  </TableCell>
                  <TableCell class="px-3 py-1.5">
                    <div>
                      {{ item.counterpartyName || item.description || '-' }}
                      <span
                        v-if="item.counterpartyCode"
                        class="text-xs text-muted-foreground tabular-nums"
                      >
                        ({{ item.counterpartyCode }})
                      </span>
                    </div>
                    <p
                      v-if="item.counterpartyName && item.description"
                      class="text-xs text-muted-foreground"
                    >
                      {{ item.description }}
                    </p>
                  </TableCell>
                  <TableCell
                    class="px-3 py-1.5 text-right font-medium tabular-nums"
                  >
                    {{ formatRupiah(item.amount) }}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell
                    colspan="5"
                    class="px-3 py-1.5 font-semibold"
                  >
                    Total Uang Tunai Diserahkan
                  </TableCell>
                  <TableCell
                    class="px-3 py-1.5 text-right font-semibold tabular-nums"
                  >
                    {{ formatRupiah(detail.deposit.totalAmount) }}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>

          <dl
            class="grid gap-2 rounded-md border bg-muted/20 p-3 sm:grid-cols-3"
            data-testid="deposit-slip-source-breakdown"
          >
            <div>
              <dt class="text-xs text-muted-foreground">Tagihan Santri</dt>
              <dd class="text-control font-semibold tabular-nums">
                {{ formatRupiah(sourceSubtotals.billPayment) }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Tabungan Tunai</dt>
              <dd class="text-control font-semibold tabular-nums">
                {{ formatRupiah(sourceSubtotals.savingsDeposit) }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Kas Masuk Lain</dt>
              <dd class="text-control font-semibold tabular-nums">
                {{ formatRupiah(sourceSubtotals.cashInflow) }}
              </dd>
            </div>
          </dl>

          <p
            v-if="detail.deposit.note"
            class="text-control text-muted-foreground"
          >
            Catatan: {{ detail.deposit.note }}
          </p>

          <div class="grid grid-cols-2 gap-8 pt-6 text-center text-control">
            <div class="space-y-14">
              <p class="font-medium">Yang Menyerahkan (Staf TU Keuangan)</p>
              <p class="border-t border-foreground pt-1">
                (..........................................)
              </p>
            </div>
            <div class="space-y-14">
              <p class="font-medium">Yang Menerima (Bendahara)</p>
              <p class="border-t border-foreground pt-1">
                (..........................................)
              </p>
            </div>
          </div>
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
          :disabled="!detail"
          data-testid="print-deposit-slip-trigger"
          @click="printReport"
        >
          <Printer aria-hidden="true" />
          Cetak
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
