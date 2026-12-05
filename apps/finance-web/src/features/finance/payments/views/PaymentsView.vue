<script setup lang="ts">
import { computed, ref } from 'vue'
import { Filter, Plus } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import VoidReasonDialog from '../../shared/components/VoidReasonDialog.vue'
import { extractFinanceError } from '../../shared/format'
import type {
  CreatePaymentPayload,
  StudentPaymentItem,
} from '../../shared/types'
import { createPaymentColumns } from '../components/paymentColumns'
import PaymentFilterFields from '../components/PaymentFilterFields.vue'
import PaymentFormDialog from '../components/PaymentFormDialog.vue'
import PaymentProofUploadDialog from '../components/PaymentProofUploadDialog.vue'
import ReceiptPrintDialog from '../../shared/components/ReceiptPrintDialog.vue'
import { paymentsService } from '../services/paymentsService'
import { usePayments } from '../composables/usePayments'

const {
  canRead,
  canCreate,
  canVoid,
  canReadBills,
  page,
  pageSize,
  sort,
  payerFilter,
  cashAccountFilter,
  statusFilter,
  dateRange,
  activeFiltersCount,
  resetFilters,
  payments,
  totalItems,
  isPending,
  isError,
  refetch,
  cashAccounts,
  students,
  applicants,
  payerDirectory,
  createMutation,
  uploadProofMutation,
  voidMutation,
  downloadProof,
} = usePayments()

const cashAccountsById = computed(
  () => new Map(cashAccounts.value.map((item) => [item.id, item])),
)

const filterOpen = ref(false)
const formOpen = ref(false)
const formError = ref<string | null>(null)

const receiptPaymentId = ref<string | null>(null)
const receiptOpen = ref(false)

const uploadTarget = ref<StudentPaymentItem | null>(null)
const uploadError = ref<string | null>(null)

const voidTarget = ref<StudentPaymentItem | null>(null)
const voidError = ref<string | null>(null)

function openCreate() {
  formError.value = null
  formOpen.value = true
}

function openReceipt(payment: StudentPaymentItem) {
  receiptPaymentId.value = payment.id
  receiptOpen.value = true
}

function openUploadProof(payment: StudentPaymentItem) {
  uploadError.value = null
  uploadTarget.value = payment
}

function openVoid(payment: StudentPaymentItem) {
  voidError.value = null
  voidTarget.value = payment
}

async function handleCreate(payload: {
  data: CreatePaymentPayload
  proofFile: File | null
}) {
  formError.value = null
  try {
    await createMutation.mutateAsync({
      payload: payload.data,
      proofFile: payload.proofFile,
    })
    formOpen.value = false
  } catch (error: unknown) {
    formError.value = extractFinanceError(
      error,
      'Gagal mencatat pembayaran loket.',
    )
  }
}

async function handleUploadProof(payload: { id: string; file: File }) {
  uploadError.value = null
  try {
    await uploadProofMutation.mutateAsync(payload)
    uploadTarget.value = null
  } catch (error: unknown) {
    uploadError.value = extractFinanceError(
      error,
      'Gagal mengunggah berkas bukti pembayaran.',
    )
  }
}

async function handleVoid(payload: {
  voidReason: string
  reversalDate?: string
}) {
  if (!voidTarget.value) return
  voidError.value = null
  try {
    await voidMutation.mutateAsync({
      id: voidTarget.value.id,
      payload,
    })
    voidTarget.value = null
  } catch (error: unknown) {
    voidError.value = extractFinanceError(
      error,
      'Gagal membatalkan pembayaran loket.',
    )
  }
}

const columns = computed(() =>
  createPaymentColumns({
    cashAccountsById: cashAccountsById.value,
    payerDirectory: payerDirectory.value,
    canCreate: canCreate.value,
    canVoid: canVoid.value,
    onPrintReceipt: openReceipt,
    onUploadProof: openUploadProof,
    onDownloadProof: (payment) => {
      void downloadProof(payment)
    },
    onVoid: openVoid,
  }),
)
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <div
      v-if="!canRead"
      class="space-y-3"
    >
      <div v-if="canCreate">
        <Button
          type="button"
          data-testid="add-payment-button"
          @click="openCreate"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </div>

      <Alert data-testid="payments-no-read-alert">
        <AlertTitle>Akses daftar pembayaran tidak tersedia</AlertTitle>
        <AlertDescription>
          Anda belum memiliki izin membaca daftar pembayaran loket
          (finance-payments.read).
        </AlertDescription>
      </Alert>
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat daftar pembayaran</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil daftar pembayaran loket.</span>
        <Button
          type="button"
          variant="outline"
          @click="() => void refetch()"
        >
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <DataTable
      v-else
      mobile="cards"
      :columns="columns"
      :data="payments"
      :is-loading="isPending"
      :total-items="totalItems"
      :page="page"
      :page-size="pageSize"
      :sort="sort"
      item-label="pembayaran"
      @update:page="page = $event"
      @update:page-size="pageSize = $event"
      @update:sort="sort = $event"
      @row-click="openReceipt"
    >
      <template #filters>
        <PaymentFilterFields
          v-model:payer-user-id="payerFilter"
          v-model:cash-account-id="cashAccountFilter"
          v-model:status="statusFilter"
          v-model:date-range="dateRange"
          :cash-accounts="cashAccounts"
          :students="students"
          :applicants="applicants"
          inline
        />
      </template>

      <template #header-left>
        <Button
          v-if="canCreate"
          type="button"
          data-testid="add-payment-button"
          @click="openCreate"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </template>

      <template #mobile-filter>
        <Button
          type="button"
          variant="outline"
          class="relative shrink-0"
          data-testid="payments-mobile-filter"
          @click="filterOpen = true"
        >
          <Filter aria-hidden="true" />
          Filter
          <span
            v-if="activeFiltersCount"
            class="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
          >
            {{ activeFiltersCount }}
          </span>
        </Button>
      </template>

      <template #mobile-chips>
        <div
          v-if="activeFiltersCount"
          class="flex flex-wrap gap-2"
        >
          <Button
            type="button"
            variant="outline"
            @click="resetFilters"
          >
            Atur Ulang Filter ({{ activeFiltersCount }})
          </Button>
        </div>
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            activeFiltersCount
              ? 'Tidak ada pembayaran yang cocok dengan filter saat ini.'
              : 'Belum ada pembayaran loket yang dicatat.'
          "
        >
          <Button
            v-if="activeFiltersCount"
            type="button"
            variant="outline"
            @click="resetFilters"
          >
            Atur Ulang Filter
          </Button>
        </DataTableEmpty>
      </template>
    </DataTable>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Pembayaran Loket"
      description="Saring daftar pembayaran berdasarkan pembayar, akun kas, status, dan rentang tanggal."
      @reset="resetFilters"
    >
      <PaymentFilterFields
        v-model:payer-user-id="payerFilter"
        v-model:cash-account-id="cashAccountFilter"
        v-model:status="statusFilter"
        v-model:date-range="dateRange"
        :cash-accounts="cashAccounts"
        :students="students"
        :applicants="applicants"
      />
    </FinanceFilterDialog>

    <PaymentFormDialog
      v-model:open="formOpen"
      :can-read-bills="canReadBills"
      :cash-accounts="cashAccounts"
      :students="students"
      :applicants="applicants"
      :submitting="createMutation.isPending.value"
      :error-message="formError"
      @submit="handleCreate"
    />

    <ReceiptPrintDialog
      v-model:open="receiptOpen"
      :payment-id="receiptPaymentId"
      :fetch-receipt="paymentsService.getReceipt"
      query-key-scope="payments"
    />

    <PaymentProofUploadDialog
      :open="uploadTarget !== null"
      :payment="uploadTarget"
      :submitting="uploadProofMutation.isPending.value"
      :error-message="uploadError"
      @update:open="(val) => val || (uploadTarget = null)"
      @submit="handleUploadProof"
    />

    <VoidReasonDialog
      :open="voidTarget !== null"
      title="Batalkan Pembayaran Loket"
      confirm-label="Batalkan Pembayaran"
      :document-number="voidTarget?.receiptNumber"
      :submitting="voidMutation.isPending.value"
      :error-message="voidError"
      @update:open="(val) => val || (voidTarget = null)"
      @submit="handleVoid"
    />
  </div>
</template>
