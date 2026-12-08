<script setup lang="ts">
import { computed, h, ref, useId } from 'vue'
import { Hash, Plus } from '@lucide/vue'
import {
  ActionCell,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { runDeleteAction } from '@/shared/api/rowDelete'
import type { TableColumn } from '@/shared/types/table'
import { LAYOUT_TYPE_LABELS } from '../config/placeholders'
import type { LetterCategory } from '../services/templatesService'

const props = defineProps<{
  categories: LetterCategory[]
  selectedYear: number
  yearOptions: number[]
  isLoading: boolean
  isError: boolean
  canManage: boolean
  deleteCategory: (category: LetterCategory) => Promise<unknown>
}>()

const emit = defineEmits<{
  'update:year': [year: number]
  add: []
  edit: [category: LetterCategory]
  sequence: [category: LetterCategory]
  retry: []
}>()

const search = ref('')
const yearFilterId = useId()
const mobileYearFilterId = useId()

const filteredCategories = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  if (!keyword) return props.categories
  return props.categories.filter(
    (item) =>
      item.code.toLocaleLowerCase('id').includes(keyword) ||
      item.name.toLocaleLowerCase('id').includes(keyword) ||
      (item.description ?? '').toLocaleLowerCase('id').includes(keyword),
  )
})

function handleYearChange(value: AcceptableValue): void {
  const parsed = Number(value)
  if (Number.isInteger(parsed) && parsed >= 2000) {
    emit('update:year', parsed)
  }
}

function formatSequence(category: LetterCategory): string {
  return String(category.lastNumber).padStart(category.sequencePadding, '0')
}

const columns = computed<TableColumn<LetterCategory>[]>(() => {
  const base: TableColumn<LetterCategory>[] = [
    {
      accessorKey: 'code',
      header: 'Kode',
      meta: {
        mobileLabel: 'Kode',
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums font-medium' }, row.original.code),
    },
    {
      accessorKey: 'name',
      header: 'Nama Kategori',
      meta: {
        strong: true,
        mobile: 'title',
      },
    },
    {
      accessorKey: 'defaultLayout',
      header: 'Tata Letak Default',
      meta: {
        mobileLabel: 'Tata Letak',
        mobileValue: (row: LetterCategory) =>
          LAYOUT_TYPE_LABELS[row.defaultLayout],
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant:
              row.original.defaultLayout === 'DECREE' ? 'info' : 'outline',
          },
          () => LAYOUT_TYPE_LABELS[row.original.defaultLayout],
        ),
    },
    {
      accessorKey: 'numberPattern',
      header: 'Pola Nomor',
      meta: {
        mobileLabel: 'Pola Nomor',
        mobileValue: (row: LetterCategory) =>
          row.numberPattern || 'Default pengaturan',
      },
      cell: ({ row }) =>
        row.original.numberPattern
          ? h('span', { class: 'tabular-nums' }, row.original.numberPattern)
          : h('span', { class: 'text-muted-foreground' }, 'Default pengaturan'),
    },
    {
      accessorKey: 'lastNumber',
      header: `Urutan (${props.selectedYear})`,
      meta: {
        align: 'center',
        mobileLabel: `Urutan (${props.selectedYear})`,
        mobileValue: (row: LetterCategory) => formatSequence(row),
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, formatSequence(row.original)),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: LetterCategory) =>
          row.isActive ? 'Aktif' : 'Nonaktif',
      },
      cell: ({ row }) =>
        h(
          Badge,
          { variant: row.original.isActive ? 'success' : 'secondary' },
          () => (row.original.isActive ? 'Aktif' : 'Nonaktif'),
        ),
    },
  ]

  if (props.canManage) {
    base.push({
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) =>
        h(ActionCell, {
          'data-testid': 'category-actions-cell',
          'data-category-code': row.original.code,
          editLabel: 'Ubah',
          deleteLabel: 'Hapus',
          deleteTitle: `Hapus Kategori ${row.original.name}?`,
          deleteDescription:
            'Kategori yang masih digunakan pada template atau surat tidak disarankan untuk dihapus.',
          items: [
            {
              label: 'Atur Nomor Urut',
              icon: Hash,
              onClick: () => emit('sequence', row.original),
            },
          ],
          onEdit: () => emit('edit', row.original),
          onDelete: (payload: {
            closeAlert: () => void
            setLoading: (state: boolean) => void
          }) =>
            runDeleteAction(payload, () => props.deleteCategory(row.original)),
        }),
    })
  }

  return base
})
</script>

<template>
  <div class="space-y-4">
    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat kategori surat</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil daftar kategori surat.</span>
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
      :data="filteredCategories"
      :is-loading="isLoading"
      :page-size="25"
      item-label="kategori"
    >
      <template #filters>
        <FloatingLabelField
          label="Tahun Counter"
          :for="yearFilterId"
          class="w-fit min-w-32"
          floating
        >
          <Select
            :model-value="String(selectedYear)"
            @update:model-value="handleYearChange"
          >
            <SelectTrigger
              :id="yearFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="year in yearOptions"
                :key="year"
                :value="String(year)"
              >
                {{ year }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>
      </template>

      <template
        v-if="canManage"
        #header-left
      >
        <Button
          type="button"
          data-testid="add-category-button"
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
          label="Cari kode atau nama kategori"
        />
      </template>

      <template #mobile-filter>
        <FloatingLabelField
          label="Tahun"
          :for="mobileYearFilterId"
          class="w-fit min-w-28"
          floating
        >
          <Select
            :model-value="String(selectedYear)"
            @update:model-value="handleYearChange"
          >
            <SelectTrigger
              :id="mobileYearFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="year in yearOptions"
                :key="year"
                :value="String(year)"
              >
                {{ year }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>
      </template>

      <template #mobile-toolbar>
        <SearchInput
          v-model="search"
          class="w-full"
          label="Cari kode atau nama kategori"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            search
              ? 'Tidak ada kategori yang sesuai dengan pencarian.'
              : 'Belum ada kategori surat yang terdaftar.'
          "
        />
      </template>
    </DataTable>
  </div>
</template>
