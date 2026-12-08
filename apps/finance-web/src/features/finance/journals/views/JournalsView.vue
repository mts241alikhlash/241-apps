<script setup lang="ts">
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Filter, Plus } from '@lucide/vue'
import { DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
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
import { extractFinanceError } from '../../shared/format'
import type {
  JournalEntryItem,
  PostManualJournalPayload,
} from '../../shared/types'
import JournalDetailDialog from '../components/JournalDetailDialog.vue'
import JournalFilterFields from '../components/JournalFilterFields.vue'
import ManualJournalDialog from '../components/ManualJournalDialog.vue'
import ReverseJournalDialog from '../components/ReverseJournalDialog.vue'
import { createJournalColumns } from '../components/journalColumns'
import { useJournals } from '../composables/useJournals'
import { journalsService } from '../services/journalsService'

const {
  canManageJournals,
  page,
  pageSize,
  sort,
  sourceTypeFilter,
  statusFilter,
  fundFilter,
  accountFilter,
  dateRange,
  activeFiltersCount,
  resetFilters,
  journals,
  totalItems,
  isPending,
  isError,
  refetch,
  accounts,
  cashAccounts,
  funds,
  postManualMutation,
  reverseMutation,
} = useJournals()

const accountsById = computed(
  () => new Map(accounts.value.map((acc) => [acc.id, acc])),
)
const fundsById = computed(
  () => new Map(funds.value.map((fund) => [fund.id, fund])),
)

const manualOpen = ref(false)
const manualError = ref<string | null>(null)

const detailId = ref<string | null>(null)
const detailOpen = ref(false)
const detailQuery = useQuery({
  queryKey: ['finance', 'journals', 'detail', detailId],
  queryFn: () => journalsService.getById(detailId.value!),
  enabled: computed(() => detailOpen.value && Boolean(detailId.value)),
})
const detailEntry = computed(
  () =>
    detailQuery.data.value ??
    journals.value.find((entry) => entry.id === detailId.value) ??
    null,
)

const reverseTarget = ref<JournalEntryItem | null>(null)
const reverseError = ref<string | null>(null)
const filterOpen = ref(false)

function openManual() {
  manualError.value = null
  manualOpen.value = true
}

function openDetail(entry: JournalEntryItem) {
  detailId.value = entry.id
  detailOpen.value = true
}

function openReverse(entry: JournalEntryItem) {
  reverseError.value = null
  reverseTarget.value = entry
}

async function handleManualSubmit(payload: PostManualJournalPayload) {
  manualError.value = null
  try {
    await postManualMutation.mutateAsync(payload)
    manualOpen.value = false
  } catch (error: unknown) {
    manualError.value = extractFinanceError(
      error,
      'Gagal memposting jurnal manual.',
    )
  }
}

async function handleReverse(payload: {
  reason: string
  reversalDate?: string
}) {
  if (!reverseTarget.value) return
  reverseError.value = null
  try {
    await reverseMutation.mutateAsync({
      id: reverseTarget.value.id,
      reason: payload.reason,
      reversalDate: payload.reversalDate,
    })
    reverseTarget.value = null
    detailOpen.value = false
  } catch (error: unknown) {
    reverseError.value = extractFinanceError(error, 'Gagal membalik jurnal.')
  }
}

const columns = computed(() =>
  createJournalColumns({
    canManage: canManageJournals.value,
    onView: openDetail,
    onReverse: openReverse,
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
        <CardTitle size="lg">Jurnal &amp; Penyesuaian</CardTitle>
        <Button
          v-if="canManageJournals"
          type="button"
          class="shrink-0"
          data-testid="add-journal-button"
          @click="openManual"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="isError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat daftar jurnal</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>Terjadi gangguan saat mengambil data jurnal akuntansi.</span>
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
          :data="journals"
          :is-loading="isPending"
          :total-items="totalItems"
          :page="page"
          :page-size="pageSize"
          :sort="sort"
          item-label="jurnal"
          @update:page="page = $event"
          @update:page-size="pageSize = $event"
          @update:sort="sort = $event"
          @row-click="openDetail"
        >
          <template #filters>
            <JournalFilterFields
              v-model:source-type="sourceTypeFilter"
              v-model:status="statusFilter"
              v-model:fund-id="fundFilter"
              v-model:account-id="accountFilter"
              v-model:date-range="dateRange"
              :funds="funds"
              :accounts="accounts"
              inline
            />
          </template>

          <template #mobile-filter>
            <Button
              type="button"
              variant="outline"
              class="relative shrink-0"
              data-testid="journals-mobile-filter"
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
                  ? 'Tidak ada jurnal yang cocok dengan filter.'
                  : 'Belum ada jurnal akuntansi tercatat.'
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
      </CardContent>
      <CardFooter plain />
    </Card>

    <FinanceFilterDialog
      v-model:open="filterOpen"
      title="Filter Jurnal"
      description="Saring daftar jurnal berdasarkan sumber, status, pos dana, akun COA, dan tanggal."
      @reset="resetFilters"
    >
      <JournalFilterFields
        v-model:source-type="sourceTypeFilter"
        v-model:status="statusFilter"
        v-model:fund-id="fundFilter"
        v-model:account-id="accountFilter"
        v-model:date-range="dateRange"
        :funds="funds"
        :accounts="accounts"
      />
    </FinanceFilterDialog>

    <ManualJournalDialog
      v-model:open="manualOpen"
      :accounts="accounts"
      :cash-accounts="cashAccounts"
      :funds="funds"
      :submitting="postManualMutation.isPending.value"
      :error-message="manualError"
      @submit="handleManualSubmit"
    />

    <JournalDetailDialog
      v-model:open="detailOpen"
      :entry="detailEntry"
      :loading="detailQuery.isFetching.value && !detailEntry"
      :accounts-by-id="accountsById"
      :funds-by-id="fundsById"
      :can-manage="canManageJournals"
      @reverse="openReverse"
    />

    <ReverseJournalDialog
      :open="reverseTarget !== null"
      :entry-number="reverseTarget?.entryNumber"
      :submitting="reverseMutation.isPending.value"
      :error-message="reverseError"
      @update:open="(val) => val || (reverseTarget = null)"
      @submit="handleReverse"
    />
  </div>
</template>
