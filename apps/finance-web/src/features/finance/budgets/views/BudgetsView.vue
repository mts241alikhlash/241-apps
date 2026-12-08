<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Filter, Plus } from '@lucide/vue'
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
import { extractFinanceError } from '../../shared/format'
import type {
  BudgetPlanItem,
  CreateBudgetPlanPayload,
  UpdateBudgetPlanPayload,
} from '../../shared/types'
import BudgetApproveDialog from '../components/BudgetApproveDialog.vue'
import BudgetFilterFields from '../components/BudgetFilterFields.vue'
import BudgetPlanFormDialog from '../components/BudgetPlanFormDialog.vue'
import { createBudgetColumns } from '../components/budgetColumns'
import { useBudgets } from '../composables/useBudgets'

const router = useRouter()

const {
  canRead,
  canManage,
  canApprove,
  academicYearFilter,
  statusFilter,
  search,
  activeFiltersCount,
  resetFilters,
  plans,
  isPending,
  isError,
  refetch,
  academicYears,
  funds,
  categories,
  createMutation,
  updateMutation,
  approveMutation,
  reviseMutation,
} = useBudgets()

const academicYearsById = computed(
  () => new Map(academicYears.value.map((item) => [item.id, item.name])),
)

const filteredPlans = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return plans.value
  return plans.value.filter((plan) => {
    const yearName =
      academicYearsById.value.get(plan.academicYearId)?.toLowerCase() ?? ''
    return plan.name.toLowerCase().includes(term) || yearName.includes(term)
  })
})

const filterOpen = ref(false)
const formOpen = ref(false)
const editingPlan = ref<BudgetPlanItem | null>(null)
const formError = ref<string | null>(null)
const approveTarget = ref<BudgetPlanItem | null>(null)

function openCreate() {
  editingPlan.value = null
  formError.value = null
  formOpen.value = true
}

function openEdit(plan: BudgetPlanItem) {
  editingPlan.value = plan
  formError.value = null
  formOpen.value = true
}

function openDetail(plan: BudgetPlanItem) {
  void router.push(`/budgets/${plan.id}`)
}

function openApprove(plan: BudgetPlanItem) {
  approveTarget.value = plan
}

async function handleCreate(payload: CreateBudgetPlanPayload) {
  formError.value = null
  try {
    await createMutation.mutateAsync(payload)
    formOpen.value = false
  } catch (error: unknown) {
    formError.value = extractFinanceError(
      error,
      'Gagal membuat rencana anggaran.',
    )
  }
}

async function handleUpdate(id: string, payload: UpdateBudgetPlanPayload) {
  formError.value = null
  try {
    await updateMutation.mutateAsync({ id, payload })
    formOpen.value = false
  } catch (error: unknown) {
    formError.value = extractFinanceError(
      error,
      'Gagal memperbarui rencana anggaran.',
    )
  }
}

async function handleConfirmApprove() {
  if (!approveTarget.value) return
  try {
    await approveMutation.mutateAsync(approveTarget.value.id)
    approveTarget.value = null
  } catch {
    return
  }
}

async function handleRevise(plan: BudgetPlanItem) {
  try {
    const revised = await reviseMutation.mutateAsync(plan.id)
    if (revised?.id) {
      void router.push(`/budgets/${revised.id}`)
    }
  } catch {
    return
  }
}

const columns = computed(() =>
  createBudgetColumns({
    academicYearsById: academicYearsById.value,
    canManage: canManage.value,
    canApprove: canApprove.value,
    onView: openDetail,
    onEdit: openEdit,
    onApprove: openApprove,
    onRevise: (plan) => {
      void handleRevise(plan)
    },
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
        <CardTitle size="lg">Anggaran RAPBM</CardTitle>
        <Button
          v-if="canManage"
          type="button"
          class="shrink-0"
          data-testid="add-budget-button"
          @click="openCreate"
        >
          <Plus aria-hidden="true" />
          Buat Draf RAPBM
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="!canRead"
          class="shrink-0"
          data-testid="budgets-no-read-alert"
        >
          <AlertTitle>Akses Anggaran RAPBM tidak tersedia</AlertTitle>
          <AlertDescription>
            Anda belum memiliki izin melihat daftar rencana anggaran RAPBM
            (finance-budgets.read).
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="isError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat daftar RAPBM</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>Data rencana anggaran dan pagu gagal diambil.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void refetch()"
            >
              Coba Lagi
            </Button>
          </AlertDescription>
        </Alert>

        <DataTable
          v-else
          mobile="cards"
          :columns="columns"
          :data="filteredPlans"
          :is-loading="isPending"
          item-label="rencana anggaran"
          @row-click="openDetail"
        >
          <template #filters>
            <BudgetFilterFields
              v-model:academic-year-id="academicYearFilter"
              v-model:status="statusFilter"
              :academic-years="academicYears"
              inline
            />
          </template>

          <template #header-right>
            <SearchInput
              v-model="search"
              label="Cari nama rencana atau tahun ajaran"
              class="sm:w-56"
            />
          </template>

          <template #mobile-filter>
            <Button
              type="button"
              variant="outline"
              class="relative shrink-0"
              data-testid="budgets-mobile-filter"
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
              label="Cari nama rencana atau tahun ajaran"
              class="w-full"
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
                  ? 'Tidak ada rencana anggaran yang cocok dengan filter saat ini.'
                  : 'Belum ada rencana anggaran RAPBM.'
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
      title="Filter Anggaran RAPBM"
      description="Saring daftar rencana anggaran berdasarkan tahun ajaran dan status persetujuan."
      @reset="resetFilters"
    >
      <BudgetFilterFields
        v-model:academic-year-id="academicYearFilter"
        v-model:status="statusFilter"
        :academic-years="academicYears"
      />
    </FinanceFilterDialog>

    <BudgetPlanFormDialog
      v-model:open="formOpen"
      :editing="editingPlan"
      :academic-years="academicYears"
      :funds="funds"
      :categories="categories"
      :submitting="
        createMutation.isPending.value || updateMutation.isPending.value
      "
      :error-message="formError"
      @create="handleCreate"
      @update="handleUpdate"
    />

    <BudgetApproveDialog
      :open="approveTarget !== null"
      :plan-name="approveTarget?.name"
      :submitting="approveMutation.isPending.value"
      @update:open="(val) => val || (approveTarget = null)"
      @confirm="handleConfirmApprove"
    />
  </div>
</template>
