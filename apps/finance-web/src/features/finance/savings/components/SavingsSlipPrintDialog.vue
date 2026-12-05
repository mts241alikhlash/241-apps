<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Printer } from '@lucide/vue'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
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
import { usePrintReport } from '../../reports/composables/usePrintReport'
import { reportsService } from '../../reports/services/reportsService'
import {
  SAVINGS_TX_STATUS_LABELS,
  SAVINGS_TX_STATUS_VARIANTS,
  SAVINGS_TX_TYPE_LABELS,
  SAVINGS_TX_TYPE_VARIANTS,
} from '../../shared/config'
import {
  formatAccountingDate,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import type { StudentSavingsTransactionItem } from '../../shared/types'

const props = defineProps<{
  open: boolean
  transaction: StudentSavingsTransactionItem | null
  studentName: string | null
  studentNis: string | null
  cashAccountName: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const { printReport } = usePrintReport()

const letterheadQuery = useQuery({
  queryKey: ['finance', 'reports', 'letterhead'],
  queryFn: () => reportsService.getLetterhead(),
  staleTime: 5 * 60_000,
  enabled: computed(() => props.open),
})

const letterhead = computed(() => letterheadQuery.data.value ?? null)

const schoolName = computed(
  () => letterhead.value?.name?.trim() || 'MTs Persis 241 Al-Ikhlash',
)

const schoolCodesLine = computed(() => {
  const parts: string[] = []
  if (letterhead.value?.nsm) parts.push(`NSM: ${letterhead.value.nsm}`)
  if (letterhead.value?.npsn) parts.push(`NPSN: ${letterhead.value.npsn}`)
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
      data-testid="savings-slip-print-dialog"
    >
      <DialogHeader
        standard
        class="no-print"
      >
        <DialogTitle>
          Slip Tabungan Santri{{
            transaction ? ` (${transaction.slipNumber})` : ''
          }}
        </DialogTitle>
        <DialogDescription>
          Pratinjau dan cetak bukti mutasi tabungan santri resmi.
        </DialogDescription>
      </DialogHeader>

      <DialogBody>
        <div
          v-if="transaction"
          class="print-report space-y-4 text-foreground"
          data-testid="savings-slip-print-sheet"
        >
          <header class="border-b-2 border-foreground pb-2 text-center">
            <p class="text-lg font-semibold uppercase tracking-wide">
              {{ schoolName }}
            </p>
            <p
              v-if="letterhead?.address"
              class="text-control text-muted-foreground"
            >
              {{ letterhead.address }}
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
              <h2 class="text-base font-semibold">SLIP TABUNGAN SANTRI</h2>
              <p class="text-control text-muted-foreground tabular-nums">
                No. Slip: {{ transaction.slipNumber }}
              </p>
            </div>
            <div class="flex flex-col items-end gap-1">
              <div class="flex items-center gap-2">
                <Badge :variant="SAVINGS_TX_TYPE_VARIANTS[transaction.type]">
                  {{ SAVINGS_TX_TYPE_LABELS[transaction.type] }}
                </Badge>
                <Badge
                  :variant="SAVINGS_TX_STATUS_VARIANTS[transaction.status]"
                >
                  {{ SAVINGS_TX_STATUS_LABELS[transaction.status] }}
                </Badge>
              </div>
              <span class="text-control text-muted-foreground tabular-nums">
                Dicetak: {{ printedDate }}
              </span>
            </div>
          </div>

          <Alert
            v-if="transaction.status === 'VOIDED'"
            variant="destructive"
          >
            <AlertDescription>
              Slip transaksi ini telah dibatalkan{{
                transaction.voidReason ? `: ${transaction.voidReason}` : '.'
              }}
            </AlertDescription>
          </Alert>

          <dl
            class="grid gap-3 rounded-md border bg-muted/30 p-3 sm:grid-cols-2"
          >
            <div>
              <dt class="text-control text-muted-foreground">Nama Santri</dt>
              <dd class="font-medium">{{ studentName || '-' }}</dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">NIS</dt>
              <dd class="font-medium tabular-nums">{{ studentNis || '-' }}</dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">
                Tanggal Transaksi
              </dt>
              <dd class="font-medium tabular-nums">
                {{ formatAccountingDate(transaction.transactionDate) }}
              </dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">
                Akun Kas / Bank
              </dt>
              <dd class="font-medium">
                {{ cashAccountName ?? transaction.cashAccountId }}
              </dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">Nominal</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(transaction.amount) }}
              </dd>
            </div>
            <div>
              <dt class="text-control text-muted-foreground">
                Saldo Setelah Transaksi
              </dt>
              <dd class="font-semibold tabular-nums">
                {{ formatRupiah(transaction.balanceAfter) }}
              </dd>
            </div>
          </dl>

          <p
            v-if="transaction.note"
            class="text-control text-muted-foreground"
          >
            Catatan: {{ transaction.note }}
          </p>

          <div class="grid grid-cols-2 gap-6 pt-6 text-center text-control">
            <div>
              <p class="text-muted-foreground">Santri / Wali</p>
              <p class="mt-6 border-t border-border pt-1 font-medium">
                {{ studentName || '....................' }}
              </p>
            </div>
            <div>
              <p class="text-muted-foreground">Petugas Loket</p>
              <p class="mt-6 border-t border-border pt-1 font-medium">
                Bagian Keuangan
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
          :disabled="!transaction || letterheadQuery.isPending.value"
          data-testid="print-savings-slip-button"
          @click="printReport"
        >
          <Printer aria-hidden="true" />
          Cetak
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
