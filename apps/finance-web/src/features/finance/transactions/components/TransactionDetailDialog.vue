<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Download, Send, UploadCloud, XCircle } from '@lucide/vue'
import { FileDropzone } from '@mts241alikhlash/ui'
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
import {
  CASH_TRANSACTION_STATUS_LABELS,
  CASH_TRANSACTION_STATUS_VARIANTS,
  CATEGORY_DIRECTION_LABELS,
} from '../../shared/config'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  CashAccountItem,
  CashTransactionItem,
  FundItem,
} from '../../shared/types'
import { validateProofFileSelection } from '../schemas/transactionSchema'

const props = defineProps<{
  open: boolean
  transaction: CashTransactionItem | null
  cashAccountsById: ReadonlyMap<string, CashAccountItem>
  fundsById: ReadonlyMap<string, FundItem>
  canCreate: boolean
  canSubmit: boolean
  canVoid: boolean
  submitting?: boolean
  uploadingProof?: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [transaction: CashTransactionItem]
  void: [transaction: CashTransactionItem]
  downloadProof: [transaction: CashTransactionItem]
  uploadProof: [payload: { id: string; file: File }]
}>()

const proofError = ref<string | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) proofError.value = null
  },
)

const canAttachProof = computed(
  () =>
    props.canCreate &&
    props.transaction !== null &&
    props.transaction.status !== 'VOIDED',
)

const canSubmitRow = computed(
  () =>
    props.canSubmit &&
    props.transaction !== null &&
    props.transaction.direction === 'OUTFLOW' &&
    (props.transaction.status === 'DRAFT' ||
      props.transaction.status === 'REJECTED'),
)

const canVoidRow = computed(
  () =>
    props.canVoid &&
    props.transaction !== null &&
    props.transaction.status === 'APPROVED',
)

function handleProofChange(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.[0]
  input.value = ''
  if (!selected || !props.transaction) return
  const validationError = validateProofFileSelection(selected)
  if (validationError) {
    proofError.value = validationError
    return
  }
  proofError.value = null
  emit('uploadProof', { id: props.transaction.id, file: selected })
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="transaction-detail-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          Detail Transaksi {{ transaction?.documentNumber ?? '' }}
        </DialogTitle>
        <DialogDescription>
          Rincian informasi transaksi kas, status persetujuan, dan lampiran
          bukti.
        </DialogDescription>
      </DialogHeader>

      <DialogBody
        v-if="transaction"
        class="space-y-4"
      >
        <dl
          class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
        >
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">No. Bukti</dt>
            <dd class="font-medium tabular-nums">
              {{ transaction.documentNumber }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Tanggal</dt>
            <dd class="font-medium tabular-nums">
              {{ formatAccountingDate(transaction.transactionDate) }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Arah</dt>
            <dd class="font-medium">
              {{ CATEGORY_DIRECTION_LABELS[transaction.direction] }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Nominal</dt>
            <dd class="font-semibold tabular-nums">
              {{ formatRupiah(transaction.amount) }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Status</dt>
            <dd>
              <Badge
                :variant="CASH_TRANSACTION_STATUS_VARIANTS[transaction.status]"
              >
                {{ CASH_TRANSACTION_STATUS_LABELS[transaction.status] }}
              </Badge>
            </dd>
          </div>
        </dl>

        <Alert
          v-if="transaction.rejectionReason"
          variant="destructive"
        >
          <AlertDescription>
            Alasan Penolakan: {{ transaction.rejectionReason }}
          </AlertDescription>
        </Alert>

        <Alert v-if="transaction.voidReason">
          <AlertDescription>
            Alasan Pembatalan: {{ transaction.voidReason }}
          </AlertDescription>
        </Alert>

        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <p class="text-control text-muted-foreground">Akun Kas / Bank</p>
            <p class="font-medium">
              {{
                cashAccountsById.get(transaction.cashAccountId)?.name ??
                transaction.cashAccountId
              }}
            </p>
          </div>
          <div>
            <p class="text-control text-muted-foreground">Pos Dana</p>
            <p class="font-medium">
              {{
                fundsById.get(transaction.fundId)?.name ?? transaction.fundId
              }}
            </p>
          </div>
          <div>
            <p class="text-control text-muted-foreground">Pihak Terkait</p>
            <p class="font-medium">{{ transaction.counterparty || '-' }}</p>
          </div>
          <div>
            <p class="text-control text-muted-foreground">Uraian</p>
            <p class="font-medium">{{ transaction.description }}</p>
          </div>
        </div>

        <div class="space-y-2 rounded-md border p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-medium">Lampiran Bukti</span>
            <Button
              v-if="transaction.proofFileId"
              type="button"
              variant="outline"
              data-testid="detail-download-proof"
              @click="emit('downloadProof', transaction)"
            >
              <Download aria-hidden="true" />
              Unduh {{ transaction.proofFile?.originalName ?? 'Bukti' }}
            </Button>
          </div>

          <p
            v-if="!transaction.proofFileId"
            class="text-control text-muted-foreground"
          >
            Belum ada berkas bukti yang diunggah.
          </p>

          <div
            v-if="canAttachProof"
            class="space-y-2 pt-1"
          >
            <FileDropzone
              accept=".pdf,.jpg,.jpeg,.png"
              :placeholder="
                transaction.proofFileId
                  ? 'Unggah berkas baru untuk mengganti bukti'
                  : 'Unggah bukti transaksi (PDF, JPG, PNG maks. 5 MB)'
              "
              :disabled="uploadingProof"
              aria-label="Unggah atau ganti bukti transaksi"
              @change="handleProofChange"
            />
            <div
              v-if="uploadingProof"
              class="flex items-center gap-2 text-control text-muted-foreground"
            >
              <UploadCloud class="size-4" />
              <span>Mengunggah bukti...</span>
            </div>
            <p
              v-if="proofError"
              role="alert"
              class="text-control text-destructive"
            >
              {{ proofError }}
            </p>
          </div>
        </div>
      </DialogBody>

      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          type="button"
          variant="outline"
          @click="emit('update:open', false)"
        >
          Tutup
        </Button>

        <div class="flex items-center gap-2">
          <Button
            v-if="canSubmitRow && transaction"
            type="button"
            :disabled="submitting"
            @click="emit('submit', transaction)"
          >
            <Send aria-hidden="true" />
            Ajukan Persetujuan
          </Button>
          <Button
            v-if="canVoidRow && transaction"
            type="button"
            variant="destructive"
            @click="emit('void', transaction)"
          >
            <XCircle aria-hidden="true" />
            Batalkan
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
