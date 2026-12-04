<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Filter, Plus } from '@lucide/vue'
import { DataTable, DataTableEmpty, SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import FinanceFilterDialog from '../../shared/components/FinanceFilterDialog.vue'
import { BILLING_CYCLE_LABELS } from '../../shared/config'
import { isOperationalFund } from '../../shared/format'
import type { AccountItem, FeeTypeItem, FundItem } from '../../shared/types'
import { createFeeTypeColumns } from './feeConfigColumns'

const props = defineProps<{
  feeTypes: FeeTypeItem[]
  funds: FundItem[]
  accounts: AccountItem[]
  isLoading: boolean
  isError: boolean
  canManage: boolean
}>()

const emit = defineEmits<{
  add: []
  edit: [row: FeeTypeItem]
  toggleStatus: [row: FeeTypeItem]
  retry: []
}>()

const fundFilter = ref('ALL')
const cycleFilter = ref<'ALL' | FeeTypeItem['billingCycle']>('ALL')
const statusFilter = ref<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')
const search = ref('')
const filterOpen = ref(false)

const fundFilterId = useId()
const cycleFilterId = useId()
const statusFilterId = useId()

const operationalFunds = computed(() => props.funds.filter(isOperationalFund))
const fundsById = computed(
  () => new Map(props.funds.map((item) => [item.id, item])),
)
const accountsById = computed(
  () => new Map(props.accounts.map((item) => [item.id, item])),
)

const filteredFeeTypes = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return props.feeTypes.filter((row) => {
    if (fundFilter.value !== 'ALL' && row.fundId !== fundFilter.value) {
      return false
    }
    if (cycleFilter.value !== 'ALL' && row.billingCycle !== cycleFilter.value) {
      return false
    }
    if (statusFilter.value === 'ACTIVE' && !row.isActive) return false
    if (statusFilter.value === 'INACTIVE' && row.isActive) return false
    if (!keyword) return true
    return (
      row.code.toLocaleLowerCase('id').includes(keyword) ||
      row.name.toLocaleLowerCase('id').includes(keyword)
    )
  })
})

const activeFiltersCount = computed(() => {
  let count = 0
  if (fundFilter.value !== 'ALL') count += 1
  if (cycleFilter.value !== 'ALL') count += 1
  if (statusFilter.value !== 'ALL') count += 1
  return count
})

function resetFilters() {
  fundFilter.value = 'ALL'
  cycleFilter.value = 'ALL'
  statusFilter.value = 'ALL'
  search.value = ''
}

const columns = computed(() =>
  createFeeTypeColumns({
    fundsById: fundsById.value,
    accountsById: accountsById.value,
    canManage: props.canManage,
    onEdit: (row) => emit('edit', row),
    onToggleStatus: (row) => emit('toggleStatus', row),
  }),
)
</script>

<template>
  <div class="space-y-4">
    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat jenis biaya</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil daftar jenis biaya.</span>
        <Button
          type="button"
          variant="outline"
          @click="emit('retry')"
        >
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <DataTable
      v-else
      mobile="cards"
      :columns="columns"
      :data="filteredFeeTypes"
      :is-loading="isLoading"
      item-label="jenis biaya"
    >
      <template #filters>
        <FloatingLabelField
          label="Pos Dana"
          :for="fundFilterId"
          class="w-fit min-w-36"
          floating
        >
          <Select v-model="fundFilter">
            <SelectTrigger
              :id="fundFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Pos</SelectItem>
              <SelectItem
                v-for="fund in operationalFunds"
                :key="fund.id"
                :value="fund.id"
              >
                {{ fund.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Siklus"
          :for="cycleFilterId"
          class="w-fit min-w-32"
          floating
        >
          <Select v-model="cycleFilter">
            <SelectTrigger
              :id="cycleFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Siklus</SelectItem>
              <SelectItem
                v-for="(label, key) in BILLING_CYCLE_LABELS"
                :key="key"
                :value="key"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Status"
          :for="statusFilterId"
          class="w-fit min-w-28"
          floating
        >
          <Select v-model="statusFilter">
            <SelectTrigger
              :id="statusFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem value="ACTIVE">Aktif</SelectItem>
              <SelectItem value="INACTIVE">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>
      </template>

      <template #header-left>
        <Button
          v-if="canManage"
          type="button"
          data-testid="add-fee-type-button"
          @click="emit('add')"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </template>

      <template #header-right>
        <SearchInput
          v-model="search"
          class="sm:w-44"
          label="Cari kode atau nama biaya"
        />
      </template>

      <template #mobile-filter>
        <Button
          type="button"
          variant="outline"
          class="relative shrink-0"
          data-testid="fee-types-mobile-filter"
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
          label="Cari kode atau nama biaya"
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
              ? 'Tidak ada jenis biaya yang sesuai dengan filter.'
              : 'Belum ada jenis biaya yang terdaftar.'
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
      title="Filter Jenis Biaya"
      description="Saring daftar jenis biaya berdasarkan pos dana, siklus, dan status."
      @reset="resetFilters"
    >
      <FloatingLabelField
        label="Pos Dana"
        floating
      >
        <Select v-model="fundFilter">
          <SelectTrigger class="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Pos</SelectItem>
            <SelectItem
              v-for="fund in operationalFunds"
              :key="fund.id"
              :value="fund.id"
            >
              {{ fund.name }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>

      <FloatingLabelField
        label="Siklus"
        floating
      >
        <Select v-model="cycleFilter">
          <SelectTrigger class="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Siklus</SelectItem>
            <SelectItem
              v-for="(label, key) in BILLING_CYCLE_LABELS"
              :key="key"
              :value="key"
            >
              {{ label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>

      <FloatingLabelField
        label="Status"
        floating
      >
        <Select v-model="statusFilter">
          <SelectTrigger class="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua</SelectItem>
            <SelectItem value="ACTIVE">Aktif</SelectItem>
            <SelectItem value="INACTIVE">Nonaktif</SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>
    </FinanceFilterDialog>
  </div>
</template>
