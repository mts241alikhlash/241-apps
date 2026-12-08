<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { DatePicker, FormattedNumberInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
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
import { Label } from '@mts241alikhlash/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import {
  formatRupiah,
  toAccountingDateInput,
  todayIsoDate,
} from '../../shared/format'
import type {
  ApproveTransferConfirmationPayload,
  CashAccountItem,
  TransferConfirmationItem,
} from '../../shared/types'

const props = defineProps<{
  open: boolean
  confirmation: TransferConfirmationItem | null
  cashAccounts: readonly CashAccountItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: { id: string; body: ApproveTransferConfirmationPayload }]
}>()

const cashAccountId = ref('')
const paymentDate = ref(todayIsoDate())
const note = ref('')
const localError = ref<string | null>(null)
const amountMap = reactive<Record<string, number>>({})

const activeAccounts = computed(() =>
  props.cashAccounts.filter(
    (account) => account.isActive && account.type === 'BANK',
  ),
)

watch(
  () => [props.open, props.confirmation] as const,
  ([isOpen, item]) => {
    if (!isOpen || !item) return
    cashAccountId.value = item.targetCashAccountId
    paymentDate.value =
      toAccountingDateInput(item.transferDate) || todayIsoDate()
    note.value = item.note ?? ''
    localError.value = null
    for (const key of Object.keys(amountMap)) delete amountMap[key]
    for (const line of item.items) {
      amountMap[line.billItemId] = line.amount
    }
  },
  { immediate: true },
)

const totalApproved = computed(() =>
  (props.confirmation?.items ?? []).reduce(
    (sum, line) => sum + (Number(amountMap[line.billItemId]) || 0),
    0,
  ),
)

function handleConfirm() {
  if (!props.confirmation) return
  localError.value = null
  const allocations = props.confirmation.items
    .map((line) => ({
      billId: line.billId,
      billItemId: line.billItemId,
      amount: Number(amountMap[line.billItemId]) || 0,
    }))
    .filter((alloc) => alloc.amount > 0)

  if (allocations.length === 0) {
    localError.value =
      'Minimal satu alokasi tagihan harus bernilai lebih dari Rp 0.'
    return
  }

  emit('submit', {
    id: props.confirmation.id,
    body: {
      cashAccountId:
        cashAccountId.value || props.confirmation.targetCashAccountId,
      paymentDate: paymentDate.value || undefined,
      allocations,
      note: note.value.trim() || null,
    },
  })
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="approve-transfer-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>
          Verifikasi &amp; Terima Transfer{{
            confirmation ? ` (${confirmation.confirmationNumber})` : ''
          }}
        </DialogTitle>
        <DialogDescription>
          Periksa mutasi bank lalu konfirmasi agar pembayaran otomatis diposting
          dan kuitansi diterbitkan.
        </DialogDescription>
      </DialogHeader>

      <DialogBody
        v-if="confirmation"
        class="space-y-4"
      >
        <Alert
          v-if="errorMessage || localError"
          variant="destructive"
          role="alert"
        >
          <AlertDescription>{{ errorMessage || localError }}</AlertDescription>
        </Alert>

        <dl class="grid gap-2 rounded-md border bg-muted/30 p-3 sm:grid-cols-2">
          <div>
            <dt class="text-xs text-muted-foreground">Santri / Pendaftar</dt>
            <dd class="text-control font-medium">
              {{ confirmation.payerName || '-' }}
              <span
                v-if="confirmation.payerCode"
                class="text-muted-foreground tabular-nums"
              >
                ({{ confirmation.payerCode }})
              </span>
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted-foreground">Nominal Diajukan</dt>
            <dd class="text-control font-semibold tabular-nums">
              {{ formatRupiah(confirmation.amount) }}
            </dd>
          </div>
        </dl>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="approve-cash-account">Akun Kas / Bank Penerima</Label>
            <Select v-model="cashAccountId">
              <SelectTrigger id="approve-cash-account">
                <SelectValue placeholder="Pilih akun kas/bank" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="account in activeAccounts"
                  :key="account.id"
                  :value="account.id"
                >
                  {{ account.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-1.5">
            <Label for="approve-payment-date">Tanggal Pembayaran</Label>
            <DatePicker
              id="approve-payment-date"
              v-model="paymentDate"
              :disabled="submitting"
            />
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <Label>Alokasi Pembayaran Tagihan</Label>
            <span class="text-control font-semibold tabular-nums">
              Total Diposting: {{ formatRupiah(totalApproved) }}
            </span>
          </div>

          <div class="space-y-2 rounded-md border p-2">
            <div
              v-for="line in confirmation.items"
              :key="line.id"
              class="flex flex-wrap items-center justify-between gap-3 rounded border bg-card px-3 py-2"
            >
              <div class="min-w-0 flex-1">
                <p class="text-control font-medium text-foreground">
                  {{ line.billItemDescription }}
                </p>
                <p class="text-xs text-muted-foreground tabular-nums">
                  {{ line.billNumber }}
                </p>
              </div>
              <div class="w-40 shrink-0">
                <FormattedNumberInput
                  v-model="amountMap[line.billItemId]"
                  prefix="Rp "
                  thousands
                  numeric
                  :disabled="submitting"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-1.5">
          <Label for="approve-transfer-note">Catatan</Label>
          <Textarea
            id="approve-transfer-note"
            v-model="note"
            rows="2"
            :disabled="submitting"
          />
        </div>
      </DialogBody>

      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          type="button"
          variant="outline"
          :disabled="submitting"
          @click="emit('update:open', false)"
        >
          Batal
        </Button>
        <Button
          type="button"
          :disabled="submitting"
          data-testid="confirm-approve-transfer-button"
          @click="handleConfirm"
        >
          {{ submitting ? 'Memproses...' : 'Terima & Posting Pembayaran' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
