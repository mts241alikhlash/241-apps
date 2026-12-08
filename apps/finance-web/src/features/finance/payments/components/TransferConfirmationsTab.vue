<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query'
import { Check, Download, Printer, RefreshCw, X } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { SearchInput } from '@mts241alikhlash/ui'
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
import { Label } from '@mts241alikhlash/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import {
  TRANSFER_CONFIRMATION_STATUS_LABELS,
  TRANSFER_CONFIRMATION_STATUS_VARIANTS,
} from '../../shared/config'
import {
  downloadBlobFile,
  extractFinanceError,
  formatAccountingDate,
  formatRupiah,
} from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import type {
  ApproveTransferConfirmationPayload,
  CashAccountItem,
  ListTransferConfirmationsQuery,
  TransferConfirmationItem,
  TransferConfirmationStatus,
} from '../../shared/types'
import { transferConfirmationsService } from '../services/transferConfirmationsService'
import ApproveTransferDialog from './ApproveTransferDialog.vue'

const props = defineProps<{
  canRead: boolean
  canCreate: boolean
  cashAccounts: readonly CashAccountItem[]
}>()

const emit = defineEmits<{
  'print-receipt': [paymentId: string]
}>()

const queryClient = useQueryClient()

const page = ref(1)
const statusFilter = ref<'ALL' | TransferConfirmationStatus>('PENDING')
const search = ref('')

watch([statusFilter, search], () => {
  page.value = 1
})

const queryParams = computed<ListTransferConfirmationsQuery>(() => ({
  page: page.value,
  limit: 20,
  ...(statusFilter.value !== 'ALL' && { status: statusFilter.value }),
  ...(search.value.trim() && { search: search.value.trim() }),
}))

const listQuery = useQuery({
  queryKey: ['finance', 'transfer-confirmations', queryParams],
  queryFn: () => transferConfirmationsService.list(queryParams.value),
  enabled: computed(() => props.canRead),
  placeholderData: keepPreviousData,
})

const items = computed(() => listQuery.data.value?.data ?? [])
const meta = computed(() => listQuery.data.value?.meta ?? null)

const approveTarget = ref<TransferConfirmationItem | null>(null)
const approveError = ref<string | null>(null)

const rejectTarget = ref<TransferConfirmationItem | null>(null)
const rejectionReason = ref('')
const rejectError = ref<string | null>(null)

const approveMutation = useMutation({
  mutationFn: (payload: {
    id: string
    body: ApproveTransferConfirmationPayload
  }) => transferConfirmationsService.approve(payload.id, payload.body),
  onSuccess: (approved) => {
    toast.success(
      `Transfer ${approved.confirmationNumber} diterima (${approved.studentPaymentReceiptNumber ?? 'Kuitansi diterbitkan'}).`,
    )
    void invalidateFinanceLedgerQueries(queryClient, [
      ['finance', 'transfer-confirmations'],
      ['finance', 'payments'],
      ['finance', 'bills'],
      ['finance', 'reports'],
    ])
  },
})

const rejectMutation = useMutation({
  mutationFn: (payload: { id: string; rejectionReason: string }) =>
    transferConfirmationsService.reject(payload.id, {
      rejectionReason: payload.rejectionReason,
    }),
  onSuccess: (rejected) => {
    toast.success(`Konfirmasi transfer ${rejected.confirmationNumber} ditolak.`)
    void queryClient.invalidateQueries({
      queryKey: ['finance', 'transfer-confirmations'],
    })
  },
})

function openApprove(item: TransferConfirmationItem) {
  approveError.value = null
  approveTarget.value = item
}

function openReject(item: TransferConfirmationItem) {
  rejectError.value = null
  rejectionReason.value = ''
  rejectTarget.value = item
}

async function handleApprove(payload: {
  id: string
  body: ApproveTransferConfirmationPayload
}) {
  approveError.value = null
  try {
    await approveMutation.mutateAsync(payload)
    approveTarget.value = null
  } catch (error: unknown) {
    approveError.value = extractFinanceError(
      error,
      'Gagal menyetujui konfirmasi transfer.',
    )
  }
}

async function handleReject() {
  if (!rejectTarget.value) return
  const trimmed = rejectionReason.value.trim()
  if (!trimmed) {
    rejectError.value = 'Alasan penolakan wajib diisi.'
    return
  }
  rejectError.value = null
  try {
    await rejectMutation.mutateAsync({
      id: rejectTarget.value.id,
      rejectionReason: trimmed,
    })
    rejectTarget.value = null
  } catch (error: unknown) {
    rejectError.value = extractFinanceError(
      error,
      'Gagal menolak konfirmasi transfer.',
    )
  }
}

async function handleDownloadProof(item: TransferConfirmationItem) {
  try {
    const blob = await transferConfirmationsService.downloadProof(item.id)
    downloadBlobFile(blob, item.proofFile.originalName)
  } catch (error: unknown) {
    toast.error(
      extractFinanceError(error, 'Gagal mengunduh berkas bukti transfer.'),
    )
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <div class="w-44">
          <Select v-model="statusFilter">
            <SelectTrigger data-testid="transfer-status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PENDING">Menunggu</SelectItem>
              <SelectItem value="APPROVED">Diterima</SelectItem>
              <SelectItem value="REJECTED">Ditolak</SelectItem>
              <SelectItem value="ALL">Semua Status</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <SearchInput
        v-model="search"
        class="w-full sm:w-64"
        label="Cari no. konfirmasi, nama, atau NIS"
      />
    </div>

    <Alert
      v-if="listQuery.isError.value"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat antrean konfirmasi transfer</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil data konfirmasi transfer.</span>
        <Button
          type="button"
          variant="outline"
          @click="() => void listQuery.refetch()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <div
      v-else-if="listQuery.isPending.value && items.length === 0"
      class="space-y-2"
    >
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-12 w-full" />
    </div>

    <div
      v-else-if="items.length === 0"
      class="rounded-md border p-8 text-center text-control text-muted-foreground"
    >
      Tidak ada konfirmasi transfer pada filter saat ini.
    </div>

    <div
      v-else
      class="overflow-x-auto rounded-md border"
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="px-3">No. Konfirmasi</TableHead>
            <TableHead class="px-3">Tgl Transfer</TableHead>
            <TableHead class="px-3">Santri / Pendaftar</TableHead>
            <TableHead class="px-3">Rekening Tujuan</TableHead>
            <TableHead class="px-3">Rincian Tagihan</TableHead>
            <TableHead class="px-3 text-right">Nominal</TableHead>
            <TableHead class="px-3">Status</TableHead>
            <TableHead class="px-3 text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="item in items"
            :key="item.id"
          >
            <TableCell
              class="px-3 py-2 font-medium tabular-nums whitespace-nowrap"
            >
              {{ item.confirmationNumber }}
            </TableCell>
            <TableCell class="px-3 py-2 tabular-nums whitespace-nowrap">
              {{ formatAccountingDate(item.transferDate) }}
            </TableCell>
            <TableCell class="px-3 py-2">
              <div class="font-medium">{{ item.payerName || '-' }}</div>
              <div
                v-if="item.payerCode"
                class="text-xs text-muted-foreground tabular-nums"
              >
                {{ item.payerCode }}
              </div>
            </TableCell>
            <TableCell class="px-3 py-2">
              <div>{{ item.targetBankName || item.targetCashAccountName }}</div>
              <div
                v-if="item.targetAccountNumber"
                class="text-xs text-muted-foreground tabular-nums"
              >
                {{ item.targetAccountNumber }}
              </div>
            </TableCell>
            <TableCell class="px-3 py-2">
              <div
                v-for="line in item.items"
                :key="line.id"
                class="text-xs"
              >
                {{ line.billItemDescription }} ({{ formatRupiah(line.amount) }})
              </div>
              <p
                v-if="item.note"
                class="mt-1 text-xs text-muted-foreground"
              >
                Catatan: {{ item.note }}
              </p>
            </TableCell>
            <TableCell
              class="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
            >
              {{ formatRupiah(item.amount) }}
            </TableCell>
            <TableCell class="px-3 py-2">
              <Badge
                :variant="TRANSFER_CONFIRMATION_STATUS_VARIANTS[item.status]"
              >
                {{ TRANSFER_CONFIRMATION_STATUS_LABELS[item.status] }}
              </Badge>
              <p
                v-if="
                  item.status === 'APPROVED' && item.studentPaymentReceiptNumber
                "
                class="mt-1 text-xs text-muted-foreground tabular-nums"
              >
                {{ item.studentPaymentReceiptNumber }}
              </p>
              <p
                v-if="item.status === 'REJECTED' && item.rejectionReason"
                class="mt-1 text-xs text-destructive"
              >
                {{ item.rejectionReason }}
              </p>
            </TableCell>
            <TableCell class="px-3 py-2 text-right">
              <div class="flex flex-wrap items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  :data-testid="`transfer-download-proof-${item.id}`"
                  @click="() => void handleDownloadProof(item)"
                >
                  <Download aria-hidden="true" />
                  Bukti
                </Button>
                <Button
                  v-if="canCreate && item.status === 'PENDING'"
                  type="button"
                  size="sm"
                  :data-testid="`transfer-approve-button-${item.id}`"
                  @click="openApprove(item)"
                >
                  <Check aria-hidden="true" />
                  Terima
                </Button>
                <Button
                  v-if="canCreate && item.status === 'PENDING'"
                  type="button"
                  variant="destructive"
                  size="sm"
                  :data-testid="`transfer-reject-button-${item.id}`"
                  @click="openReject(item)"
                >
                  <X aria-hidden="true" />
                  Tolak
                </Button>
                <Button
                  v-if="item.status === 'APPROVED' && item.studentPaymentId"
                  type="button"
                  variant="outline"
                  size="sm"
                  @click="emit('print-receipt', item.studentPaymentId!)"
                >
                  <Printer aria-hidden="true" />
                  Kuitansi
                </Button>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <div
      v-if="meta && (meta.totalPages ?? 1) > 1"
      class="flex items-center justify-between gap-2 text-control text-muted-foreground"
    >
      <span>Halaman {{ meta.page }} dari {{ meta.totalPages }}</span>
      <div class="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          :disabled="page <= 1"
          @click="page -= 1"
        >
          Sebelumnya
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          :disabled="page >= (meta.totalPages ?? 1)"
          @click="page += 1"
        >
          Berikutnya
        </Button>
      </div>
    </div>

    <ApproveTransferDialog
      :open="approveTarget !== null"
      :confirmation="approveTarget"
      :cash-accounts="cashAccounts"
      :submitting="approveMutation.isPending.value"
      :error-message="approveError"
      @update:open="(val) => val || (approveTarget = null)"
      @submit="handleApprove"
    />

    <Dialog
      :open="rejectTarget !== null"
      @update:open="(val) => val || (rejectTarget = null)"
    >
      <DialogContent
        size="md"
        data-testid="reject-transfer-dialog"
        @open-auto-focus.prevent
      >
        <DialogHeader standard>
          <DialogTitle>
            Tolak Konfirmasi Transfer{{
              rejectTarget ? ` (${rejectTarget.confirmationNumber})` : ''
            }}
          </DialogTitle>
          <DialogDescription>
            Tuliskan alasan penolakan agar santri atau wali dapat mengirim ulang
            bukti yang sesuai.
          </DialogDescription>
        </DialogHeader>

        <DialogBody class="space-y-3">
          <Alert
            v-if="rejectError"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ rejectError }}</AlertDescription>
          </Alert>

          <div class="space-y-1.5">
            <Label for="reject-transfer-reason">Alasan Penolakan</Label>
            <Textarea
              id="reject-transfer-reason"
              v-model="rejectionReason"
              name="rejectionReason"
              rows="3"
              placeholder="Contoh: Mutasi belum masuk atau nominal berbeda"
              :disabled="rejectMutation.isPending.value"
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
            :disabled="rejectMutation.isPending.value"
            @click="rejectTarget = null"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            :disabled="rejectMutation.isPending.value"
            data-testid="confirm-reject-transfer-button"
            @click="handleReject"
          >
            {{
              rejectMutation.isPending.value ? 'Memproses...' : 'Tolak Transfer'
            }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
