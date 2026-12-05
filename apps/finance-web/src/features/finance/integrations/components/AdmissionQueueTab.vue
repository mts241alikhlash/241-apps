<script setup lang="ts">
import { computed, ref, useId, watchEffect } from 'vue'
import { AlertTriangle, CheckCircle2, RefreshCw } from '@lucide/vue'
import { AppCombobox, DatePicker } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import {
  ADMISSION_PAYMENT_STATUS_LABELS,
  ADMISSION_PAYMENT_STATUS_VARIANTS,
} from '../../shared/config'
import {
  formatAccountingDate,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import type {
  AdmissionPaymentIntegrationItem,
  CashAccountItem,
  PostAdmissionPaymentsPayload,
} from '../../shared/types'

const props = defineProps<{
  payments: AdmissionPaymentIntegrationItem[]
  cashAccounts: CashAccountItem[]
  isTruncated?: boolean
  isPending: boolean
  isError: boolean
  canPost: boolean
  posting: boolean
}>()

const emit = defineEmits<{
  refresh: []
  post: [payload: PostAdmissionPaymentsPayload]
}>()

const cashAccountId = ref('')
const transactionDate = ref(todayIsoDate())
const selectedIds = ref<string[]>([])

const cashSelectId = useId()
const dateInputId = useId()

const activeCashAccounts = computed(() =>
  props.cashAccounts.filter((item) => item.isActive),
)

const cashAccountOptions = computed(() =>
  activeCashAccounts.value.map((item) => ({
    value: item.id,
    label: `${item.code} - ${item.name}`,
  })),
)

watchEffect(() => {
  if (!cashAccountId.value && activeCashAccounts.value.length > 0) {
    const preferred =
      activeCashAccounts.value.find((item) => item.isDefault) ??
      activeCashAccounts.value[0]
    if (preferred) {
      cashAccountId.value = preferred.id
    }
  }
})

function isPostable(item: AdmissionPaymentIntegrationItem): boolean {
  return (
    item.status === 'VERIFIED' && item.amount > 0 && !item.importedJournalId
  )
}

const postablePayments = computed(() => props.payments.filter(isPostable))

const hasMismatchItems = computed(() =>
  props.payments.some((item) => item.statusMismatch),
)

const selectedPayments = computed(() => {
  const chosen = new Set(selectedIds.value)
  return postablePayments.value.filter((item) => chosen.has(item.paymentId))
})

const selectedTotal = computed(() =>
  selectedPayments.value.reduce((acc, item) => acc + item.amount, 0),
)

const allPostableSelected = computed(
  () =>
    postablePayments.value.length > 0 &&
    selectedPayments.value.length === postablePayments.value.length,
)

const canSubmit = computed(
  () =>
    props.canPost &&
    !props.posting &&
    selectedPayments.value.length > 0 &&
    Boolean(cashAccountId.value) &&
    Boolean(transactionDate.value),
)

function toggleOne(paymentId: string, checked: boolean) {
  const next = new Set(selectedIds.value)
  if (checked) {
    next.add(paymentId)
  } else {
    next.delete(paymentId)
  }
  selectedIds.value = Array.from(next)
}

function toggleAll(checked: boolean) {
  selectedIds.value = checked
    ? postablePayments.value.map((item) => item.paymentId)
    : []
}

function handlePost() {
  if (!canSubmit.value) return
  emit('post', {
    paymentIds: selectedPayments.value.map((item) => item.paymentId),
    cashAccountId: cashAccountId.value,
    transactionDate: transactionDate.value,
  })
}

defineExpose({
  clearSelection() {
    selectedIds.value = []
  },
})
</script>

<template>
  <div class="space-y-4">
    <Alert
      v-if="hasMismatchItems"
      variant="destructive"
      role="alert"
    >
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>Perubahan Status PPDB Terdeteksi</AlertTitle>
      <AlertDescription>
        Terdapat pembayaran PPDB yang sudah diposting ke jurnal namun statusnya
        berubah setelah posting. Buat jurnal balik manual bila perlu membatalkan
        pencatatan kasnya.
      </AlertDescription>
    </Alert>

    <Alert
      v-if="isTruncated"
      data-testid="admission-queue-truncated-alert"
    >
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>Batas Tampilan Antrean Tercapai</AlertTitle>
      <AlertDescription>
        Antrean menampilkan hingga 500 pembayaran PPDB terbaru. Posting item
        yang ada untuk melihat antrean berikutnya.
      </AlertDescription>
    </Alert>

    <Card gap="none">
      <CardHeader standard>
        <div
          class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <CardTitle size="md">Tujuan Kas &amp; Tanggal Posting PPDB</CardTitle>
          <Button
            type="button"
            variant="outline"
            :disabled="isPending"
            @click="emit('refresh')"
          >
            <RefreshCw aria-hidden="true" />
            Muat Ulang Antrean
          </Button>
        </div>
      </CardHeader>
      <CardContent variant="standard">
        <div class="grid gap-4 md:grid-cols-3 md:items-end">
          <FloatingLabelField
            label="Akun Kas Penerima (Pos PPDB)"
            :for="cashSelectId"
            required
            floating
          >
            <AppCombobox
              :id="cashSelectId"
              v-model="cashAccountId"
              :options="cashAccountOptions"
              placeholder="Pilih akun kas..."
              :disabled="!canPost || posting"
              data-testid="admission-cash-account-select"
            />
          </FloatingLabelField>

          <FloatingLabelField
            label="Tanggal Posting Jurnal"
            :for="dateInputId"
            required
            floating
          >
            <DatePicker
              :id="dateInputId"
              v-model="transactionDate"
              :disabled="!canPost || posting"
              data-testid="admission-date-input"
            />
          </FloatingLabelField>

          <div
            class="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/30 px-3 py-2"
          >
            <div>
              <p class="text-xs text-muted-foreground">
                Dipilih: {{ selectedPayments.length }} item
              </p>
              <p class="text-sm font-semibold tabular-nums">
                {{ formatRupiah(selectedTotal) }}
              </p>
            </div>
            <Button
              type="button"
              :disabled="!canSubmit"
              data-testid="post-admission-button"
              @click="handlePost"
            >
              <CheckCircle2 aria-hidden="true" />
              {{ posting ? 'Memposting...' : 'Posting Terpilih' }}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat antrean pembayaran PPDB</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Data pembayaran dari layanan PPDB belum berhasil diambil.</span>
        <Button
          type="button"
          variant="outline"
          @click="emit('refresh')"
        >
          Coba Lagi
        </Button>
      </AlertDescription>
    </Alert>

    <Card
      v-else
      gap="none"
    >
      <CardHeader standard>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <CardTitle size="md">Daftar Pembayaran PPDB</CardTitle>
          <p class="text-xs text-muted-foreground">
            Hanya pembayaran Terverifikasi dengan nominal lebih dari Rp 0 yang
            dapat diposting.
          </p>
        </div>
      </CardHeader>
      <CardContent variant="standard">
        <p
          v-if="isPending"
          class="py-6 text-center text-sm text-muted-foreground"
        >
          Memuat antrean pembayaran PPDB...
        </p>

        <p
          v-else-if="payments.length === 0"
          class="py-6 text-center text-sm text-muted-foreground"
        >
          Belum ada pembayaran PPDB yang tersedia di antrean.
        </p>

        <div
          v-else
          class="overflow-x-auto"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead class="w-10">
                  <Checkbox
                    :model-value="allPostableSelected"
                    :disabled="
                      postablePayments.length === 0 || !canPost || posting
                    "
                    aria-label="Pilih semua pembayaran PPDB siap posting"
                    @update:model-value="(val) => toggleAll(Boolean(val))"
                  />
                </TableHead>
                <TableHead>No. Pendaftaran &amp; Pendaftar</TableHead>
                <TableHead>Gelombang</TableHead>
                <TableHead>Status PPDB</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead class="text-right">Nominal</TableHead>
                <TableHead>Jurnal &amp; Catatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="item in payments"
                :key="item.paymentId"
              >
                <TableCell>
                  <Checkbox
                    :model-value="selectedIds.includes(item.paymentId)"
                    :disabled="!isPostable(item) || !canPost || posting"
                    :data-testid="`admission-select-${item.paymentId}`"
                    :aria-label="`Pilih ${item.registrationNumber}`"
                    @update:model-value="
                      (val) => toggleOne(item.paymentId, Boolean(val))
                    "
                  />
                </TableCell>
                <TableCell>
                  <div class="font-medium text-foreground">
                    {{ item.applicantName }}
                  </div>
                  <div class="text-xs text-muted-foreground tabular-nums">
                    {{ item.registrationNumber }}
                  </div>
                </TableCell>
                <TableCell>{{ item.waveName }}</TableCell>
                <TableCell>
                  <div class="flex flex-wrap items-center gap-2">
                    <Badge
                      :variant="ADMISSION_PAYMENT_STATUS_VARIANTS[item.status]"
                    >
                      {{ ADMISSION_PAYMENT_STATUS_LABELS[item.status] }}
                    </Badge>
                    <Badge
                      v-if="item.statusMismatch"
                      variant="destructive"
                      :data-testid="`admission-mismatch-badge-${item.paymentId}`"
                    >
                      Status Tidak Sinkron
                    </Badge>
                  </div>
                </TableCell>
                <TableCell class="tabular-nums">
                  {{
                    formatAccountingDate(item.transferDate ?? item.verifiedAt)
                  }}
                </TableCell>
                <TableCell class="text-right font-medium tabular-nums">
                  {{ formatRupiah(item.amount) }}
                </TableCell>
                <TableCell>
                  <div
                    v-if="item.importedEntryNumber"
                    class="space-y-1 text-xs"
                  >
                    <div class="font-medium tabular-nums">
                      {{ item.importedEntryNumber }}
                    </div>
                    <p
                      v-if="item.statusMismatch"
                      class="text-destructive"
                    >
                      Sudah diposting, status kini bukan Terverifikasi. Lakukan
                      jurnal balik manual bila dibatalkan.
                    </p>
                  </div>
                  <span
                    v-else-if="item.amount <= 0"
                    class="text-xs text-muted-foreground"
                  >
                    Nominal Rp 0 (tidak diposting)
                  </span>
                  <span
                    v-else-if="item.status !== 'VERIFIED'"
                    class="text-xs text-muted-foreground"
                  >
                    Menunggu verifikasi PPDB
                  </span>
                  <span
                    v-else
                    class="text-xs text-muted-foreground"
                  >
                    Siap diposting
                  </span>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
