<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  DatePicker,
  FileDropzone,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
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
import { formatRupiah, todayIsoDate } from '@/features/finance/shared/format'
import { validateProofFileSelection } from '@/features/finance/shared/schemas/proofSchema'
import type {
  MeBankAccountItem,
  StudentBillItem,
} from '@/features/finance/shared/types'
import type { CreateMeTransferConfirmationPayload } from '../api/myFinanceApi'

const props = defineProps<{
  open: boolean
  bankAccounts: readonly MeBankAccountItem[]
  bills: readonly StudentBillItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: CreateMeTransferConfirmationPayload]
}>()

const targetCashAccountId = ref('')
const transferDate = ref(todayIsoDate())
const note = ref('')
const proofFile = ref<File | null>(null)
const formError = ref<string | null>(null)

const selectedMap = reactive<Record<string, boolean>>({})
const amountMap = reactive<Record<string, number>>({})

interface PayableLine {
  billId: string
  billNumber: string
  billItemId: string
  description: string
  remainingAmount: number
}

const payableLines = computed<PayableLine[]>(() => {
  const lines: PayableLine[] = []
  for (const bill of props.bills) {
    if (bill.status === 'VOIDED' || bill.remainingAmount <= 0) continue
    for (const item of bill.items) {
      if (item.isVoided || item.remainingAmount <= 0) continue
      lines.push({
        billId: bill.id,
        billNumber: bill.billNumber,
        billItemId: item.id,
        description: item.description,
        remainingAmount: item.remainingAmount,
      })
    }
  }
  return lines
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    const defaultAccount =
      props.bankAccounts.find((acc) => acc.isDefault) ?? props.bankAccounts[0]
    targetCashAccountId.value = defaultAccount?.id ?? ''
    transferDate.value = todayIsoDate()
    note.value = ''
    proofFile.value = null
    formError.value = null
    for (const key of Object.keys(selectedMap)) delete selectedMap[key]
    for (const key of Object.keys(amountMap)) delete amountMap[key]
    for (const line of payableLines.value) {
      selectedMap[line.billItemId] = false
      amountMap[line.billItemId] = line.remainingAmount
    }
  },
)

watch(
  payableLines,
  (lines) => {
    if (!props.open) return
    for (const line of lines) {
      if (!(line.billItemId in selectedMap)) {
        selectedMap[line.billItemId] = false
      }
      if (!(line.billItemId in amountMap)) {
        amountMap[line.billItemId] = line.remainingAmount
      }
    }
  },
  { immediate: true },
)

const totalTransfer = computed(() =>
  payableLines.value.reduce((acc, line) => {
    if (!selectedMap[line.billItemId]) return acc
    return acc + (Number(amountMap[line.billItemId]) || 0)
  }, 0),
)

function handleProofChange(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.[0]
  input.value = ''
  if (!selected) return
  const validationError = validateProofFileSelection(selected)
  if (validationError) {
    formError.value = validationError
    proofFile.value = null
    return
  }
  formError.value = null
  proofFile.value = selected
}

function clearProof() {
  proofFile.value = null
}

function handleSubmit() {
  formError.value = null
  if (!targetCashAccountId.value) {
    formError.value = 'Pilih rekening bank tujuan terlebih dahulu.'
    return
  }
  if (!transferDate.value) {
    formError.value = 'Tanggal transfer wajib diisi.'
    return
  }
  const items: { billId: string; billItemId: string; amount: number }[] = []
  for (const line of payableLines.value) {
    if (!selectedMap[line.billItemId]) continue
    const amount = Number(amountMap[line.billItemId]) || 0
    if (amount <= 0) {
      formError.value = `Nominal untuk ${line.description} harus lebih dari Rp 0.`
      return
    }
    if (amount > line.remainingAmount) {
      formError.value = `Nominal untuk ${line.description} melebihi sisa tagihan (${formatRupiah(line.remainingAmount)}).`
      return
    }
    items.push({
      billId: line.billId,
      billItemId: line.billItemId,
      amount,
    })
  }
  if (items.length === 0) {
    formError.value = 'Pilih minimal satu komponen tagihan yang dibayarkan.'
    return
  }
  if (!proofFile.value) {
    formError.value =
      'Unggah bukti transfer (PDF, JPG, atau PNG) terlebih dahulu.'
    return
  }
  emit('submit', {
    targetCashAccountId: targetCashAccountId.value,
    transferDate: transferDate.value,
    items,
    note: note.value.trim() || null,
    file: proofFile.value,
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
      data-testid="transfer-confirmation-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>Kirim Konfirmasi Transfer</DialogTitle>
        <DialogDescription>
          Pilih rekening tujuan, komponen tagihan yang dibayarkan, dan unggah
          bukti transfer untuk diverifikasi bendahara.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <Alert
          v-if="errorMessage || formError"
          variant="destructive"
          role="alert"
        >
          <AlertDescription>{{ errorMessage || formError }}</AlertDescription>
        </Alert>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="transfer-bank-account">Rekening Bank Tujuan</Label>
            <Select
              v-model="targetCashAccountId"
              :disabled="submitting"
            >
              <SelectTrigger id="transfer-bank-account">
                <SelectValue placeholder="Pilih rekening bank" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="account in bankAccounts"
                  :key="account.id"
                  :value="account.id"
                >
                  {{ account.bankName || account.name }}
                  {{
                    account.accountNumber ? `· ${account.accountNumber}` : ''
                  }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-1.5">
            <Label for="transfer-date-input">Tanggal Transfer</Label>
            <DatePicker
              id="transfer-date-input"
              v-model="transferDate"
              :disabled="submitting"
            />
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <Label>Komponen Tagihan yang Dibayarkan</Label>
            <span class="text-control font-semibold tabular-nums">
              Total: {{ formatRupiah(totalTransfer) }}
            </span>
          </div>

          <div
            v-if="payableLines.length === 0"
            class="rounded-md border bg-muted/30 p-3 text-control text-muted-foreground"
          >
            Tidak ada tagihan aktif yang belum lunas.
          </div>

          <div
            v-else
            class="max-h-56 space-y-2 overflow-auto rounded-md border p-2"
          >
            <div
              v-for="line in payableLines"
              :key="line.billItemId"
              class="flex flex-wrap items-center justify-between gap-3 rounded border bg-card px-3 py-2"
            >
              <label
                class="flex min-w-0 flex-1 cursor-pointer items-start gap-2"
              >
                <input
                  v-model="selectedMap[line.billItemId]"
                  type="checkbox"
                  class="mt-1 size-4 accent-primary"
                  :data-testid="`transfer-item-checkbox-${line.billItemId}`"
                  :disabled="submitting"
                />
                <span class="min-w-0">
                  <span class="block text-control font-medium text-foreground">
                    {{ line.description }}
                  </span>
                  <span
                    class="block text-xs text-muted-foreground tabular-nums"
                  >
                    {{ line.billNumber }} · Sisa
                    {{ formatRupiah(line.remainingAmount) }}
                  </span>
                </span>
              </label>
              <div class="w-40 shrink-0">
                <FormattedNumberInput
                  v-model="amountMap[line.billItemId]"
                  prefix="Rp "
                  thousands
                  numeric
                  :disabled="submitting || !selectedMap[line.billItemId]"
                  :data-testid="`transfer-item-amount-${line.billItemId}`"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-1.5">
          <Label>Bukti Transfer (PDF / JPG / PNG, maks. 5 MB)</Label>
          <FileDropzone
            accept=".pdf,.jpg,.jpeg,.png"
            hint="Format PDF, JPG, atau PNG (maks. 5 MB)"
            :file-name="proofFile?.name ?? null"
            :clearable="Boolean(proofFile)"
            :disabled="submitting"
            aria-label="Unggah bukti transfer"
            @change="handleProofChange"
            @clear="clearProof"
          />
        </div>

        <div class="space-y-1.5">
          <Label for="transfer-note-input">Catatan</Label>
          <Textarea
            id="transfer-note-input"
            v-model="note"
            rows="2"
            placeholder="Contoh: Transfer dari rekening a.n. Bapak Ahmad"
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
          :disabled="
            submitting || bankAccounts.length === 0 || payableLines.length === 0
          "
          data-testid="submit-transfer-confirmation-button"
          @click="handleSubmit"
        >
          {{ submitting ? 'Mengirim...' : 'Kirim' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
