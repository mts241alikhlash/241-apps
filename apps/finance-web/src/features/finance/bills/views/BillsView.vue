<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Filter, Layers, Plus } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import { BILL_STATUS_LABELS, PAYER_KIND_LABELS } from '../../shared/config'
import { downloadCsvExcel } from '../../shared/exportCsv'
import { extractFinanceError, formatAccountingDate } from '../../shared/format'
import type {
  BulkSppPayload,
  BulkSppResult,
  IssueBillPayload,
  StudentBillItem,
} from '../../shared/types'
import { createBillColumns } from '../components/billColumns'
import BillFilterFields from '../components/BillFilterFields.vue'
import BulkSppDialog from '../components/BulkSppDialog.vue'
import IssueBillDialog from '../components/IssueBillDialog.vue'
import { useBills } from '../composables/useBills'

const router = useRouter()

const {
  canRead,
  canCreate,
  canCreatePayment,
  page,
  pageSize,
  sort,
  fundFilter,
  academicYearFilter,
  gradeFilter,
  statusFilter,
  overdueOnlyFilter,
  openingBalanceFilter,
  search,
  activeFiltersCount,
  resetFilters,
  bills,
  gradeNameByUserId,
  totalItems,
  isPending,
  isError,
  refetch,
  funds,
  feeTypes,
  feePackages,
  academicYears,
  semesters,
  grades,
  classrooms,
  students,
  applicants,
  issueMutation,
  bulkSppMutation,
} = useBills()

const filterOpen = ref(false)
const issueDialogOpen = ref(false)
const issueError = ref<string | null>(null)

const bulkDialogOpen = ref(false)
const bulkError = ref<string | null>(null)
const bulkResult = ref<BulkSppResult | null>(null)

function openIssueDialog() {
  issueError.value = null
  issueDialogOpen.value = true
}

function openBulkDialog() {
  bulkError.value = null
  bulkResult.value = null
  bulkDialogOpen.value = true
}

function openDetail(row: StudentBillItem) {
  void router.push(`/bills/${row.id}`)
}

function openPay(row: StudentBillItem) {
  void router.push({
    name: 'finance-payments-new',
    query: {
      payerUserId: row.payerUserId,
      payerKind: row.payerKind,
    },
  })
}

function handleExportCsv() {
  downloadCsvExcel(
    'tagihan-santri.csv',
    [
      'No. Tagihan',
      'Nama Pembayar',
      'Kode',
      'Tingkat / Kelas',
      'Kategori',
      'Tgl Terbit',
      'Jatuh Tempo',
      'Total',
      'Dibayar',
      'Sisa Tagihan',
      'Status',
    ],
    bills.value.map((row) => [
      row.billNumber,
      row.payerNameSnapshot,
      row.payerCodeSnapshot,
      gradeNameByUserId.value.get(row.payerUserId) ?? '-',
      PAYER_KIND_LABELS[row.payerKind],
      formatAccountingDate(row.issueDate),
      formatAccountingDate(row.dueDate),
      row.totalAmount,
      row.paidAmount,
      row.remainingAmount,
      BILL_STATUS_LABELS[row.status],
    ]),
  )
}

async function handleIssue(payload: IssueBillPayload) {
  issueError.value = null
  try {
    await issueMutation.mutateAsync(payload)
    issueDialogOpen.value = false
  } catch (error: unknown) {
    issueError.value = extractFinanceError(error, 'Gagal menerbitkan tagihan.')
  }
}

async function handleBulkSpp(payload: BulkSppPayload) {
  bulkError.value = null
  try {
    bulkResult.value = await bulkSppMutation.mutateAsync(payload)
  } catch (error: unknown) {
    bulkError.value = extractFinanceError(
      error,
      'Gagal membuat tagihan SPP massal.',
    )
  }
}

const columns = computed(() =>
  createBillColumns({
    onView: openDetail,
    canPay: canCreatePayment.value,
    onPay: openPay,
    gradeByUserId: gradeNameByUserId.value,
  }),
)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Tagihan &amp; Tunggakan</CardTitle>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            v-if="canRead && bills.length > 0"
            type="button"
            variant="outline"
            data-testid="export-bills-button"
            @click="handleExportCsv"
          >
            <Download aria-hidden="true" />
            Unduh Excel
          </Button>
          <Button
            v-if="canCreate"
            type="button"
            data-testid="issue-bill-button"
            @click="openIssueDialog"
          >
            <Plus aria-hidden="true" />
            Terbitkan Tagihan
          </Button>
          <Button
            v-if="canCreate"
            type="button"
            variant="outline"
            data-testid="bulk-spp-button"
            @click="openBulkDialog"
          >
            <Layers aria-hidden="true" />
            Generate SPP Massal
          </Button>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="!canRead"
          class="shrink-0"
          data-testid="bills-no-read-alert"
        >
          <AlertTitle>Akses daftar tagihan tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin membaca daftar tagihan santri
            (finance-bills.read).
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="isError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat daftar tagihan</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span
              >Terjadi gangguan saat mengambil daftar tagihan dan
              tunggakan.</span
            >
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
          :data="bills"
          :is-loading="isPending"
          :total-items="totalItems"
          :page="page"
          :page-size="pageSize"
          :sort="sort"
          item-label="tagihan"
          @update:page="page = $event"
          @update:page-size="pageSize = $event"
          @update:sort="sort = $event"
          @row-click="openDetail"
        >
          <template #filters>
            <BillFilterFields
              v-model:fund-id="fundFilter"
              v-model:academic-year-id="academicYearFilter"
              v-model:grade-id="gradeFilter"
              v-model:status="statusFilter"
              v-model:overdue-only="overdueOnlyFilter"
              v-model:opening-balance="openingBalanceFilter"
              :funds="funds"
              :academic-years="academicYears"
              :grades="grades"
              inline
            />
          </template>

          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-44"
              label="Cari nomor tagihan atau nama"
            />
          </template>

          <template #mobile-filter>
            <Button
              type="button"
              variant="outline"
              class="relative shrink-0"
              data-testid="bills-mobile-filter"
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

          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              class="w-full"
              label="Cari nomor tagihan atau nama"
            />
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
                activeFiltersCount || search
                  ? 'Tidak ada tagihan yang cocok dengan filter saat ini.'
                  : 'Belum ada tagihan santri atau pendaftar yang diterbitkan.'
              "
            >
              <Button
                v-if="activeFiltersCount || search"
                type="button"
                variant="outline"
                @click="resetFilters"
              >
                Atur Ulang Filter
              </Button>
            </DataTableEmpty>
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Tagihan & Tunggakan"
      description="Saring daftar tagihan berdasarkan pos dana, tahun ajaran, status, jatuh tempo, dan saldo awal."
      @reset="resetFilters"
    >
      <BillFilterFields
        v-model:fund-id="fundFilter"
        v-model:academic-year-id="academicYearFilter"
        v-model:grade-id="gradeFilter"
        v-model:status="statusFilter"
        v-model:overdue-only="overdueOnlyFilter"
        v-model:opening-balance="openingBalanceFilter"
        :funds="funds"
        :academic-years="academicYears"
        :grades="grades"
      />
    </FinanceFilterDialog>

    <IssueBillDialog
      v-model:open="issueDialogOpen"
      :fee-types="feeTypes"
      :fee-packages="feePackages"
      :academic-years="academicYears"
      :semesters="semesters"
      :students="students"
      :applicants="applicants"
      :submitting="issueMutation.isPending.value"
      :error-message="issueError"
      @submit="handleIssue"
    />

    <BulkSppDialog
      v-model:open="bulkDialogOpen"
      :fee-types="feeTypes"
      :academic-years="academicYears"
      :semesters="semesters"
      :grades="grades"
      :classrooms="classrooms"
      :students="students"
      :result="bulkResult"
      :submitting="bulkSppMutation.isPending.value"
      :error-message="bulkError"
      @submit="handleBulkSpp"
      @reset-result="bulkResult = null"
    />
  </div>
</template>
