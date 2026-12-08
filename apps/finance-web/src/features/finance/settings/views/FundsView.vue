<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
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
import { extractFinanceError } from '../../shared/format'
import type {
  CreateCategoryPayload,
  CreateFundPayload,
  FundItem,
  TransactionCategoryItem,
  UpdateCategoryPayload,
  UpdateFundPayload,
} from '../../shared/types'
import CategoryFormDialog from '../components/CategoryFormDialog.vue'
import { createFundColumns } from '../components/fundColumns'
import FundCategoriesPanel from '../components/FundCategoriesPanel.vue'
import FundFormDialog from '../components/FundFormDialog.vue'
import { useFundsSettings } from '../composables/useFundsSettings'

const {
  funds,
  fundsPending,
  fundsError,
  refetchFunds,
  accounts,
  selectedFundId,
  selectedFund,
  categories,
  categoriesPending,
  categoriesError,
  refetchCategories,
  createFundMutation,
  updateFundMutation,
  setFundStatusMutation,
  removeFundMutation,
  createCategoryMutation,
  updateCategoryMutation,
  setCategoryStatusMutation,
} = useFundsSettings()

const fundDialogOpen = ref(false)
const editingFund = ref<FundItem | null>(null)
const fundFormError = ref<string | null>(null)

const categoryDialogOpen = ref(false)
const editingCategory = ref<TransactionCategoryItem | null>(null)
const categoryFormError = ref<string | null>(null)

function openCreateFund() {
  editingFund.value = null
  fundFormError.value = null
  fundDialogOpen.value = true
}

function openEditFund(fund: FundItem) {
  editingFund.value = fund
  fundFormError.value = null
  fundDialogOpen.value = true
}

async function handleCreateFund(payload: CreateFundPayload) {
  fundFormError.value = null
  try {
    await createFundMutation.mutateAsync(payload)
    fundDialogOpen.value = false
  } catch (error: unknown) {
    fundFormError.value = extractFinanceError(error, 'Gagal menyimpan pos.')
  }
}

async function handleUpdateFund(payload: {
  id: string
  data: UpdateFundPayload
}) {
  fundFormError.value = null
  try {
    await updateFundMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    fundDialogOpen.value = false
  } catch (error: unknown) {
    fundFormError.value = extractFinanceError(error, 'Gagal memperbarui pos.')
  }
}

function openCreateCategory(fund: FundItem) {
  selectedFundId.value = fund.id
  editingCategory.value = null
  categoryFormError.value = null
  categoryDialogOpen.value = true
}

function openEditCategory(category: TransactionCategoryItem) {
  editingCategory.value = category
  categoryFormError.value = null
  categoryDialogOpen.value = true
}

async function handleCreateCategory(payload: {
  fundId: string
  data: CreateCategoryPayload
}) {
  categoryFormError.value = null
  try {
    await createCategoryMutation.mutateAsync({
      fundId: payload.fundId,
      payload: payload.data,
    })
    categoryDialogOpen.value = false
  } catch (error: unknown) {
    categoryFormError.value = extractFinanceError(
      error,
      'Gagal menyimpan kategori.',
    )
  }
}

async function handleUpdateCategory(payload: {
  fundId: string
  categoryId: string
  data: UpdateCategoryPayload
}) {
  categoryFormError.value = null
  try {
    await updateCategoryMutation.mutateAsync({
      fundId: payload.fundId,
      categoryId: payload.categoryId,
      payload: payload.data,
    })
    categoryDialogOpen.value = false
  } catch (error: unknown) {
    categoryFormError.value = extractFinanceError(
      error,
      'Gagal memperbarui kategori.',
    )
  }
}

const isFundExpanded = (fund: FundItem) => selectedFundId.value === fund.id

function toggleFund(fund: FundItem) {
  selectedFundId.value = selectedFundId.value === fund.id ? null : fund.id
}

const columns = computed(() =>
  createFundColumns({
    isExpanded: isFundExpanded,
    onToggleExpand: toggleFund,
    onAddCategory: openCreateCategory,
    onEdit: openEditFund,
    onToggleStatus: (fund) => {
      void setFundStatusMutation.mutateAsync({
        id: fund.id,
        isActive: !fund.isActive,
      })
    },
    onDelete: (fund) => removeFundMutation.mutateAsync(fund.id),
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
        <CardTitle size="lg">Pos &amp; Kategori</CardTitle>
        <Button
          v-if="!fundsError"
          type="button"
          class="shrink-0"
          data-testid="add-fund-button"
          @click="openCreateFund"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <Alert
          v-if="fundsError"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Gagal memuat daftar pos</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>Terjadi kesalahan saat mengambil data pos dana.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void refetchFunds()"
            >
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>

        <DataTable
          v-else
          mobile="cards"
          :columns="columns"
          :data="funds"
          :is-loading="fundsPending"
          :row-clickable="() => true"
          :row-expanded="isFundExpanded"
          hide-pagination
          hide-per-page
          item-label="pos dana"
          @row-click="toggleFund"
        >
          <template #expanded>
            <FundCategoriesPanel
              :categories="categories"
              :accounts="accounts"
              :is-loading="categoriesPending"
              :is-error="categoriesError"
              @edit="openEditCategory"
              @toggle-status="
                (cat) =>
                  void setCategoryStatusMutation.mutateAsync({
                    fundId: cat.fundId,
                    categoryId: cat.id,
                    isActive: !cat.isActive,
                  })
              "
              @retry="() => void refetchCategories()"
            />
          </template>
          <template #empty>
            <DataTableEmpty
              message="Belum ada pos dana yang terdaftar. Tambahkan pos operasional untuk mulai mengelola kategori transaksi."
            />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <FundFormDialog
      v-model:open="fundDialogOpen"
      :editing="editingFund"
      :submitting="
        createFundMutation.isPending.value || updateFundMutation.isPending.value
      "
      :error-message="fundFormError"
      @create="handleCreateFund"
      @update="handleUpdateFund"
    />

    <CategoryFormDialog
      v-if="selectedFund"
      v-model:open="categoryDialogOpen"
      :fund-id="selectedFund.id"
      :accounts="accounts"
      :editing="editingCategory"
      :submitting="
        createCategoryMutation.isPending.value ||
        updateCategoryMutation.isPending.value
      "
      :error-message="categoryFormError"
      @create="handleCreateCategory"
      @update="handleUpdateCategory"
    />
  </div>
</template>
