<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Check, Pencil, Printer, RefreshCw, Send, X } from '@lucide/vue'
import { DatePicker, DateRangePicker, SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { Input } from '@mts241alikhlash/ui/input'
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import {
  CASHIER_DEPOSIT_SOURCE_LABELS,
  CASHIER_DEPOSIT_SOURCE_SHORT_LABELS,
  CASHIER_DEPOSIT_SOURCE_VARIANTS,
  CASHIER_DEPOSIT_STATUS_LABELS,
  CASHIER_DEPOSIT_STATUS_VARIANTS,
} from '../../shared/config'
import {
  extractFinanceError,
  formatAccountingDate,
  formatRupiah,
  toAccountingDateInput,
  todayIsoDate,
} from '../../shared/format'
import type {
  CashierDepositItem,
  CashierDepositSourceItemPayload,
  CashierDepositSourceType,
} from '../../shared/types'
import DepositSlipPrintDialog from '../components/DepositSlipPrintDialog.vue'
import { useDeposits } from '../composables/useDeposits'

const {
  canRead,
  canCreate,
  canApprove,
  unremittedSourceFilter,
  unremittedDateRange,
  unremittedSearch,
  unremitted,
  unremittedLoading,
  unremittedError,
  refetchUnremitted,
  depositsPage,
  depositsStatusFilter,
  depositsSearch,
  deposits,
  depositsMeta,
  depositsLoading,
  depositsError,
  refetchDeposits,
  createMutation,
  updateMutation,
  submitMutation,
  receiveMutation,
  rejectMutation,
} = useDeposits()

function receiptKey(refItem: CashierDepositSourceItemPayload): string {
  return `${refItem.sourceType}:${refItem.sourceId}`
}

const activeTab = ref<'unremitted' | 'deposits'>('unremitted')

const selectedKeys = reactive<Record<string, boolean>>({})
const depositDate = ref(todayIsoDate())
const depositNote = ref('')
const createError = ref<string | null>(null)

watch(unremitted, (rows) => {
  const validKeys = new Set(rows.map((item) => receiptKey(item)))
  for (const key of Object.keys(selectedKeys)) {
    if (!validKeys.has(key)) {
      delete selectedKeys[key]
    }
  }
})

const selectedReceipts = computed(() =>
  unremitted.value.filter((item) => selectedKeys[receiptKey(item)]),
)

const totalUnremittedAmount = computed(() =>
  unremitted.value.reduce((sum, item) => sum + item.amount, 0),
)

const selectedTotalAmount = computed(() =>
  selectedReceipts.value.reduce((sum, item) => sum + item.amount, 0),
)

const selectedBreakdown = computed(() => {
  let billPayment = 0
  let savingsDeposit = 0
  let cashInflow = 0
  for (const item of selectedReceipts.value) {
    if (item.sourceType === 'BILL_PAYMENT') billPayment += item.amount
    else if (item.sourceType === 'SAVINGS_DEPOSIT')
      savingsDeposit += item.amount
    else cashInflow += item.amount
  }
  return { billPayment, savingsDeposit, cashInflow }
})

const allSelected = computed(
  () =>
    unremitted.value.length > 0 &&
    unremitted.value.every((item) => Boolean(selectedKeys[receiptKey(item)])),
)

function toggleSelectAll(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  for (const item of unremitted.value) {
    selectedKeys[receiptKey(item)] = checked
  }
}

function clearDateRange() {
  unremittedDateRange.value = { start: '', end: '' }
}

async function handleCreateDeposit() {
  createError.value = null
  const items: CashierDepositSourceItemPayload[] = selectedReceipts.value.map(
    (item) => ({
      sourceType: item.sourceType,
      sourceId: item.sourceId,
    }),
  )
  if (items.length === 0) {
    createError.value = 'Pilih minimal satu penerimaan kas tunai untuk disetor.'
    return
  }
  try {
    await createMutation.mutateAsync({
      depositDate: depositDate.value || todayIsoDate(),
      items,
      note: depositNote.value.trim() || null,
    })
    for (const item of items) delete selectedKeys[receiptKey(item)]
    depositNote.value = ''
    activeTab.value = 'deposits'
  } catch (error: unknown) {
    createError.value = extractFinanceError(
      error,
      'Gagal membuat konsep setoran kasir.',
    )
  }
}

const printDepositId = ref<string | null>(null)
const printOpen = ref(false)

function openPrintSlip(deposit: CashierDepositItem) {
  printDepositId.value = deposit.id
  printOpen.value = true
}

const editTarget = ref<CashierDepositItem | null>(null)
const editDate = ref(todayIsoDate())
const editNote = ref('')
const editSelectedKeys = reactive<Record<string, boolean>>({})
const editError = ref<string | null>(null)

interface EditDepositCandidate {
  key: string
  sourceType: CashierDepositSourceType
  sourceId: string
  documentNumber: string
  label: string
  amount: number
  isVoided: boolean
}

const editCandidates = computed<EditDepositCandidate[]>(() => {
  if (!editTarget.value) return []
  const byKey = new Map<string, EditDepositCandidate>()
  for (const item of editTarget.value.items) {
    const key = receiptKey(item)
    byKey.set(key, {
      key,
      sourceType: item.sourceType,
      sourceId: item.sourceId,
      documentNumber: item.documentNumber,
      label: item.counterpartyName || item.description || '-',
      amount: item.amount,
      isVoided: item.sourceStatus === 'VOIDED',
    })
  }
  for (const receipt of unremitted.value) {
    const key = receiptKey(receipt)
    if (byKey.has(key)) continue
    byKey.set(key, {
      key,
      sourceType: receipt.sourceType,
      sourceId: receipt.sourceId,
      documentNumber: receipt.documentNumber,
      label: receipt.counterpartyName || receipt.description || '-',
      amount: receipt.amount,
      isVoided: false,
    })
  }
  return [...byKey.values()]
})

function openEditDraft(deposit: CashierDepositItem) {
  editTarget.value = deposit
  editDate.value = toAccountingDateInput(deposit.depositDate) || todayIsoDate()
  editNote.value = deposit.note ?? ''
  editError.value = null
  for (const key of Object.keys(editSelectedKeys)) delete editSelectedKeys[key]
  for (const item of deposit.items) {
    editSelectedKeys[receiptKey(item)] = item.sourceStatus !== 'VOIDED'
  }
}

async function handleSaveEditDraft() {
  if (!editTarget.value) return
  editError.value = null
  const items: CashierDepositSourceItemPayload[] = editCandidates.value
    .filter((candidate) => editSelectedKeys[candidate.key])
    .map((candidate) => ({
      sourceType: candidate.sourceType,
      sourceId: candidate.sourceId,
    }))
  if (items.length === 0) {
    editError.value = 'Minimal satu penerimaan kas tunai harus tetap dipilih.'
    return
  }
  try {
    await updateMutation.mutateAsync({
      id: editTarget.value.id,
      body: {
        depositDate: editDate.value || todayIsoDate(),
        items,
        note: editNote.value.trim() || null,
      },
    })
    editTarget.value = null
  } catch (error: unknown) {
    editError.value = extractFinanceError(
      error,
      'Gagal memperbarui konsep setoran.',
    )
  }
}

const actionError = ref<string | null>(null)

async function handleSubmitDeposit(deposit: CashierDepositItem) {
  actionError.value = null
  try {
    await submitMutation.mutateAsync(deposit.id)
  } catch (error: unknown) {
    actionError.value = extractFinanceError(
      error,
      'Gagal mengajukan setoran ke bendahara.',
    )
  }
}

async function handleReceiveDeposit(deposit: CashierDepositItem) {
  actionError.value = null
  try {
    await receiveMutation.mutateAsync(deposit.id)
  } catch (error: unknown) {
    actionError.value = extractFinanceError(
      error,
      'Gagal mengonfirmasi penerimaan setoran.',
    )
  }
}

const rejectTarget = ref<CashierDepositItem | null>(null)
const rejectionReason = ref('')
const rejectError = ref<string | null>(null)

function openRejectDialog(deposit: CashierDepositItem) {
  rejectTarget.value = deposit
  rejectionReason.value = ''
  rejectError.value = null
}

async function handleConfirmReject() {
  if (!rejectTarget.value) return
  const trimmed = rejectionReason.value.trim()
  if (!trimmed) {
    rejectError.value = 'Alasan penolakan setoran wajib diisi.'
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
    rejectError.value = extractFinanceError(error, 'Gagal menolak setoran.')
  }
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Setor Bendahara</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto p-4"
      >
        <Alert
          v-if="!canRead"
          class="shrink-0"
        >
          <AlertTitle>Akses setoran kasir tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin membaca daftar pembayaran loket
            (finance-payments.read).
          </AlertDescription>
        </Alert>

        <Tabs
          v-else
          v-model="activeTab"
          class="shrink-0"
        >
          <Card
            gap="none"
            class="overflow-hidden"
          >
            <CardHeader
              class="flex flex-row flex-wrap items-stretch justify-between gap-3 border-b bg-muted/30 px-4 py-0 [.border-b]:pb-0"
            >
              <TabsList class="-mb-px items-stretch border-b-0">
                <TabsTrigger value="unremitted">Belum Setor</TabsTrigger>
                <TabsTrigger value="deposits">Daftar Setor</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent class="p-4">
              <TabsContent
                value="unremitted"
                class="space-y-4"
              >
                <div
                  class="grid gap-3 rounded-md border bg-muted/20 p-3 lg:grid-cols-2"
                >
                  <div class="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p class="text-xs text-muted-foreground">
                        Total Kas Tunai Belum Disetor
                      </p>
                      <p class="text-base font-semibold tabular-nums">
                        {{ formatRupiah(totalUnremittedAmount) }}
                      </p>
                      <p class="text-xs text-muted-foreground tabular-nums">
                        {{ unremitted.length }} dokumen tunai
                      </p>
                    </div>
                    <div>
                      <p class="text-xs text-muted-foreground">
                        Terpilih untuk Konsep Setor
                      </p>
                      <p
                        class="text-base font-semibold text-primary tabular-nums"
                      >
                        {{ formatRupiah(selectedTotalAmount) }}
                      </p>
                      <p class="text-xs text-muted-foreground tabular-nums">
                        {{ selectedReceipts.length }} dokumen · Tagihan
                        {{ formatRupiah(selectedBreakdown.billPayment) }} ·
                        Tabungan
                        {{ formatRupiah(selectedBreakdown.savingsDeposit) }} ·
                        Kas Lain
                        {{ formatRupiah(selectedBreakdown.cashInflow) }}
                      </p>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-end justify-end gap-2">
                    <div class="w-44">
                      <Select
                        v-model="unremittedSourceFilter"
                        data-testid="unremitted-source-filter"
                      >
                        <SelectTrigger class="w-full">
                          <SelectValue placeholder="Semua Sumber" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Semua Sumber</SelectItem>
                          <SelectItem
                            v-for="(
                              label, key
                            ) in CASHIER_DEPOSIT_SOURCE_LABELS"
                            :key="key"
                            :value="key"
                          >
                            {{ label }}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div class="flex items-center gap-1.5">
                      <div class="w-56">
                        <DateRangePicker
                          v-model="unremittedDateRange"
                          placeholder="Rentang tanggal"
                          data-testid="unremitted-date-range"
                        />
                      </div>
                      <Button
                        v-if="
                          unremittedDateRange.start || unremittedDateRange.end
                        "
                        type="button"
                        variant="ghost"
                        size="sm"
                        @click="clearDateRange"
                      >
                        Reset
                      </Button>
                    </div>

                    <SearchInput
                      v-model="unremittedSearch"
                      class="w-full sm:w-52"
                      label="Cari dokumen, nama, atau NIS"
                    />
                  </div>
                </div>

                <Alert
                  v-if="createError"
                  variant="destructive"
                  role="alert"
                >
                  <AlertDescription>{{ createError }}</AlertDescription>
                </Alert>

                <div
                  v-if="canCreate"
                  class="flex flex-wrap items-end gap-3 rounded-md border bg-card p-3"
                >
                  <div class="w-44 space-y-1">
                    <Label for="deposit-date-input">Tanggal Setor</Label>
                    <DatePicker
                      id="deposit-date-input"
                      v-model="depositDate"
                      :disabled="createMutation.isPending.value"
                    />
                  </div>
                  <div class="min-w-48 flex-1 space-y-1">
                    <Label for="deposit-note-input">Catatan Setoran</Label>
                    <Input
                      id="deposit-note-input"
                      v-model="depositNote"
                      placeholder="Contoh: Setoran kas tunai loket hari ini"
                      :disabled="createMutation.isPending.value"
                    />
                  </div>
                  <Button
                    type="button"
                    :disabled="
                      createMutation.isPending.value ||
                      selectedReceipts.length === 0
                    "
                    data-testid="create-deposit-button"
                    @click="handleCreateDeposit"
                  >
                    {{
                      createMutation.isPending.value
                        ? 'Menyimpan...'
                        : 'Buat Konsep Setor'
                    }}
                  </Button>
                </div>

                <Alert
                  v-if="unremittedError"
                  variant="destructive"
                  role="alert"
                >
                  <AlertTitle>Gagal memuat penerimaan belum disetor</AlertTitle>
                  <AlertDescription
                    class="flex items-center justify-between gap-2"
                  >
                    <span
                      >Terjadi gangguan saat memuat penerimaan kas tunai.</span
                    >
                    <Button
                      type="button"
                      variant="outline"
                      @click="() => void refetchUnremitted()"
                    >
                      <RefreshCw aria-hidden="true" />
                      Muat Ulang
                    </Button>
                  </AlertDescription>
                </Alert>

                <div
                  v-else-if="unremittedLoading && unremitted.length === 0"
                  class="space-y-2"
                >
                  <Skeleton class="h-12 w-full" />
                  <Skeleton class="h-12 w-full" />
                </div>

                <div
                  v-else-if="unremitted.length === 0"
                  class="rounded-md border p-8 text-center text-control text-muted-foreground"
                >
                  Semua penerimaan tunai sudah masuk ke daftar setoran.
                </div>

                <div
                  v-else
                  class="overflow-x-auto rounded-md border"
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead class="w-10 px-3">
                          <input
                            type="checkbox"
                            class="size-4 accent-primary"
                            :checked="allSelected"
                            aria-label="Pilih semua penerimaan"
                            @change="toggleSelectAll"
                          />
                        </TableHead>
                        <TableHead class="px-3">Sumber</TableHead>
                        <TableHead class="px-3">No. Dokumen</TableHead>
                        <TableHead class="px-3">Tanggal</TableHead>
                        <TableHead class="px-3"
                          >Pembayar / Keterangan</TableHead
                        >
                        <TableHead class="px-3">Akun Kas</TableHead>
                        <TableHead class="px-3 text-right">Nominal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow
                        v-for="item in unremitted"
                        :key="receiptKey(item)"
                      >
                        <TableCell class="px-3 py-2">
                          <input
                            v-model="selectedKeys[receiptKey(item)]"
                            type="checkbox"
                            class="size-4 accent-primary"
                            :data-testid="`unremitted-checkbox-${receiptKey(item)}`"
                          />
                        </TableCell>
                        <TableCell class="px-3 py-2 whitespace-nowrap">
                          <Badge
                            :variant="
                              CASHIER_DEPOSIT_SOURCE_VARIANTS[item.sourceType]
                            "
                          >
                            {{
                              CASHIER_DEPOSIT_SOURCE_SHORT_LABELS[
                                item.sourceType
                              ]
                            }}
                          </Badge>
                        </TableCell>
                        <TableCell
                          class="px-3 py-2 font-medium tabular-nums whitespace-nowrap"
                        >
                          {{ item.documentNumber }}
                        </TableCell>
                        <TableCell
                          class="px-3 py-2 tabular-nums whitespace-nowrap"
                        >
                          {{ formatAccountingDate(item.transactionDate) }}
                        </TableCell>
                        <TableCell class="px-3 py-2">
                          <div class="font-medium">
                            {{
                              item.counterpartyName || item.description || '-'
                            }}
                          </div>
                          <div
                            v-if="item.counterpartyCode"
                            class="text-xs text-muted-foreground tabular-nums"
                          >
                            {{ item.counterpartyCode }}
                          </div>
                          <div
                            v-else-if="
                              item.counterpartyName && item.description
                            "
                            class="text-xs text-muted-foreground"
                          >
                            {{ item.description }}
                          </div>
                        </TableCell>
                        <TableCell class="px-3 py-2">
                          {{ item.cashAccountName }}
                        </TableCell>
                        <TableCell
                          class="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                        >
                          {{ formatRupiah(item.amount) }}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              <TabsContent
                value="deposits"
                class="space-y-4"
              >
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="w-44">
                    <Select v-model="depositsStatusFilter">
                      <SelectTrigger>
                        <SelectValue placeholder="Semua Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Semua Status</SelectItem>
                        <SelectItem value="DRAFT">Draf</SelectItem>
                        <SelectItem value="SUBMITTED">Diajukan</SelectItem>
                        <SelectItem value="RECEIVED">Diterima</SelectItem>
                        <SelectItem value="REJECTED">Ditolak</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <SearchInput
                    v-model="depositsSearch"
                    class="w-full sm:w-64"
                    label="Cari no. setoran atau catatan"
                  />
                </div>

                <Alert
                  v-if="actionError"
                  variant="destructive"
                  role="alert"
                >
                  <AlertDescription>{{ actionError }}</AlertDescription>
                </Alert>

                <Alert
                  v-if="depositsError"
                  variant="destructive"
                  role="alert"
                >
                  <AlertTitle>Gagal memuat daftar setoran</AlertTitle>
                  <AlertDescription
                    class="flex items-center justify-between gap-2"
                  >
                    <span>Terjadi gangguan saat mengambil daftar setoran.</span>
                    <Button
                      type="button"
                      variant="outline"
                      @click="() => void refetchDeposits()"
                    >
                      <RefreshCw aria-hidden="true" />
                      Muat Ulang
                    </Button>
                  </AlertDescription>
                </Alert>

                <div
                  v-else-if="depositsLoading && deposits.length === 0"
                  class="space-y-2"
                >
                  <Skeleton class="h-12 w-full" />
                  <Skeleton class="h-12 w-full" />
                </div>

                <div
                  v-else-if="deposits.length === 0"
                  class="rounded-md border p-8 text-center text-control text-muted-foreground"
                >
                  Belum ada setoran kasir yang tercatat.
                </div>

                <div
                  v-else
                  class="overflow-x-auto rounded-md border"
                >
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead class="px-3">No. Setoran</TableHead>
                        <TableHead class="px-3">Tanggal Setor</TableHead>
                        <TableHead class="px-3 text-right">Dokumen</TableHead>
                        <TableHead class="px-3 text-right"
                          >Total Nominal</TableHead
                        >
                        <TableHead class="px-3">Catatan</TableHead>
                        <TableHead class="px-3">Status</TableHead>
                        <TableHead class="px-3 text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow
                        v-for="deposit in deposits"
                        :key="deposit.id"
                      >
                        <TableCell
                          class="px-3 py-2 font-medium tabular-nums whitespace-nowrap"
                        >
                          {{ deposit.depositNumber }}
                        </TableCell>
                        <TableCell
                          class="px-3 py-2 tabular-nums whitespace-nowrap"
                        >
                          {{ formatAccountingDate(deposit.depositDate) }}
                        </TableCell>
                        <TableCell class="px-3 py-2 text-right tabular-nums">
                          {{ deposit.items.length }}
                        </TableCell>
                        <TableCell
                          class="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap"
                        >
                          {{ formatRupiah(deposit.totalAmount) }}
                        </TableCell>
                        <TableCell
                          class="px-3 py-2 text-control text-muted-foreground"
                        >
                          {{ deposit.note || '-' }}
                        </TableCell>
                        <TableCell class="px-3 py-2">
                          <Badge
                            :variant="
                              CASHIER_DEPOSIT_STATUS_VARIANTS[deposit.status]
                            "
                          >
                            {{ CASHIER_DEPOSIT_STATUS_LABELS[deposit.status] }}
                          </Badge>
                          <p
                            v-if="
                              deposit.status === 'REJECTED' &&
                              deposit.rejectionReason
                            "
                            class="mt-1 text-xs text-destructive"
                          >
                            {{ deposit.rejectionReason }}
                          </p>
                        </TableCell>
                        <TableCell class="px-3 py-2 text-right">
                          <div
                            class="flex flex-wrap items-center justify-end gap-1.5"
                          >
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              :data-testid="`print-deposit-button-${deposit.id}`"
                              @click="openPrintSlip(deposit)"
                            >
                              <Printer aria-hidden="true" />
                              Pengantar
                            </Button>
                            <Button
                              v-if="
                                canCreate &&
                                (deposit.status === 'DRAFT' ||
                                  deposit.status === 'REJECTED')
                              "
                              type="button"
                              variant="outline"
                              size="sm"
                              :data-testid="`edit-deposit-button-${deposit.id}`"
                              @click="openEditDraft(deposit)"
                            >
                              <Pencil aria-hidden="true" />
                              Revisi
                            </Button>
                            <Button
                              v-if="canCreate && deposit.status === 'DRAFT'"
                              type="button"
                              size="sm"
                              :disabled="submitMutation.isPending.value"
                              :data-testid="`submit-deposit-button-${deposit.id}`"
                              @click="handleSubmitDeposit(deposit)"
                            >
                              <Send aria-hidden="true" />
                              Ajukan
                            </Button>
                            <Button
                              v-if="
                                canApprove && deposit.status === 'SUBMITTED'
                              "
                              type="button"
                              size="sm"
                              :disabled="receiveMutation.isPending.value"
                              :data-testid="`receive-deposit-button-${deposit.id}`"
                              @click="handleReceiveDeposit(deposit)"
                            >
                              <Check aria-hidden="true" />
                              Terima
                            </Button>
                            <Button
                              v-if="
                                canApprove && deposit.status === 'SUBMITTED'
                              "
                              type="button"
                              variant="destructive"
                              size="sm"
                              :data-testid="`reject-deposit-button-${deposit.id}`"
                              @click="openRejectDialog(deposit)"
                            >
                              <X aria-hidden="true" />
                              Tolak
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                <div
                  v-if="depositsMeta && (depositsMeta.totalPages ?? 1) > 1"
                  class="flex items-center justify-between gap-2 text-control text-muted-foreground"
                >
                  <span>
                    Halaman {{ depositsMeta.page }} dari
                    {{ depositsMeta.totalPages }}
                  </span>
                  <div class="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      :disabled="depositsPage <= 1"
                      @click="depositsPage -= 1"
                    >
                      Sebelumnya
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      :disabled="depositsPage >= (depositsMeta.totalPages ?? 1)"
                      @click="depositsPage += 1"
                    >
                      Berikutnya
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </CardContent>
      <CardFooter plain />
    </Card>

    <DepositSlipPrintDialog
      v-model:open="printOpen"
      :deposit-id="printDepositId"
    />

    <Dialog
      :open="editTarget !== null"
      @update:open="(val) => val || (editTarget = null)"
    >
      <DialogContent
        size="xl"
        data-testid="edit-deposit-dialog"
        @open-auto-focus.prevent
      >
        <DialogHeader standard>
          <DialogTitle>
            Revisi Konsep Setoran{{
              editTarget ? ` (${editTarget.depositNumber})` : ''
            }}
          </DialogTitle>
          <DialogDescription>
            Sesuaikan tanggal, catatan, atau daftar penerimaan tunai yang ikut
            disetor, lalu simpan kembali sebagai draf.
          </DialogDescription>
        </DialogHeader>

        <DialogBody
          v-if="editTarget"
          class="space-y-4"
        >
          <Alert
            v-if="editError"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ editError }}</AlertDescription>
          </Alert>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="edit-deposit-date">Tanggal Setor</Label>
              <DatePicker
                id="edit-deposit-date"
                v-model="editDate"
              />
            </div>
            <div class="space-y-1.5">
              <Label for="edit-deposit-note">Catatan</Label>
              <Input
                id="edit-deposit-note"
                v-model="editNote"
              />
            </div>
          </div>

          <div class="space-y-2">
            <Label>Dokumen dalam Setoran &amp; Penerimaan Belum Disetor</Label>
            <div
              class="max-h-56 space-y-1.5 overflow-auto rounded-md border p-2"
            >
              <label
                v-for="item in editCandidates"
                :key="item.key"
                class="flex cursor-pointer items-center justify-between gap-2 rounded border bg-card px-3 py-1.5 text-control"
              >
                <span class="flex flex-wrap items-center gap-2">
                  <input
                    v-model="editSelectedKeys[item.key]"
                    type="checkbox"
                    class="size-4 accent-primary"
                    :disabled="item.isVoided"
                  />
                  <Badge
                    :variant="CASHIER_DEPOSIT_SOURCE_VARIANTS[item.sourceType]"
                  >
                    {{ CASHIER_DEPOSIT_SOURCE_SHORT_LABELS[item.sourceType] }}
                  </Badge>
                  <span class="font-medium tabular-nums">
                    {{ item.documentNumber }}
                  </span>
                  <span class="text-muted-foreground">
                    {{ item.label }}
                  </span>
                  <Badge
                    v-if="item.isVoided"
                    variant="destructive"
                  >
                    Dibatalkan
                  </Badge>
                </span>
                <span class="font-medium tabular-nums">
                  {{ formatRupiah(item.amount) }}
                </span>
              </label>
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
            :disabled="updateMutation.isPending.value"
            @click="editTarget = null"
          >
            Batal
          </Button>
          <Button
            type="button"
            :disabled="updateMutation.isPending.value"
            @click="handleSaveEditDraft"
          >
            {{
              updateMutation.isPending.value ? 'Menyimpan...' : 'Simpan Draf'
            }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog
      :open="rejectTarget !== null"
      @update:open="(val) => val || (rejectTarget = null)"
    >
      <DialogContent
        size="md"
        data-testid="reject-deposit-dialog"
        @open-auto-focus.prevent
      >
        <DialogHeader standard>
          <DialogTitle>
            Tolak Setoran{{
              rejectTarget ? ` (${rejectTarget.depositNumber})` : ''
            }}
          </DialogTitle>
          <DialogDescription>
            Dokumen penerimaan tunai dalam setoran ini akan dilepaskan agar staf
            TU Keuangan dapat merevisi atau menyetor ulang.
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
            <Label for="reject-deposit-reason">Alasan Penolakan</Label>
            <Textarea
              id="reject-deposit-reason"
              v-model="rejectionReason"
              name="rejectionReason"
              rows="3"
              placeholder="Contoh: Jumlah uang fisik kurang Rp 50.000"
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
            data-testid="confirm-reject-deposit-button"
            @click="handleConfirmReject"
          >
            {{
              rejectMutation.isPending.value ? 'Memproses...' : 'Tolak Setoran'
            }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
