<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Filter, Layers, Plus } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import { extractFinanceError } from '../../shared/format'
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
  page,
  pageSize,
  sort,
  fundFilter,
  academicYearFilter,
  statusFilter,
  overdueOnlyFilter,
  openingBalanceFilter,
  search,
  activeFiltersCount,
  resetFilters,
  bills,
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
  }),
)
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <div
      v-if="!canRead"
      class="space-y-3"
    >
      <div
        v-if="canCreate"
        class="flex flex-wrap gap-2"
      >
        <Button
          type="button"
          data-testid="issue-bill-button"
          @click="openIssueDialog"
        >
          <Plus aria-hidden="true" />
          Terbitkan Tagihan
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid="bulk-spp-button"
          @click="openBulkDialog"
        >
          <Layers aria-hidden="true" />
          Generate SPP Massal
        </Button>
      </div>

      <Alert data-testid="bills-no-read-alert">
        <AlertTitle>Akses daftar tagihan tidak tersedia</AlertTitle>
        <AlertDescription>
          Anda belum memiliki izin membaca daftar tagihan santri
          (finance-bills.read).
        </AlertDescription>
      </Alert>
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat daftar tagihan</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span
          >Terjadi gangguan saat mengambil daftar tagihan dan tunggakan.</span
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
          v-model:status="statusFilter"
          v-model:overdue-only="overdueOnlyFilter"
          v-model:opening-balance="openingBalanceFilter"
          :funds="funds"
          :academic-years="academicYears"
          inline
        />
      </template>

      <template #header-left>
        <div
          v-if="canCreate"
          class="flex flex-wrap items-center gap-2"
        >
          <Button
            type="button"
            data-testid="issue-bill-button"
            @click="openIssueDialog"
          >
            <Plus aria-hidden="true" />
            Terbitkan Tagihan
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="bulk-spp-button"
            @click="openBulkDialog"
          >
            <Layers aria-hidden="true" />
            Generate SPP Massal
          </Button>
        </div>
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

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Tagihan & Tunggakan"
      description="Saring daftar tagihan berdasarkan pos dana, tahun ajaran, status, jatuh tempo, dan saldo awal."
      @reset="resetFilters"
    >
      <BillFilterFields
        v-model:fund-id="fundFilter"
        v-model:academic-year-id="academicYearFilter"
        v-model:status="statusFilter"
        v-model:overdue-only="overdueOnlyFilter"
        v-model:opening-balance="openingBalanceFilter"
        :funds="funds"
        :academic-years="academicYears"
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
