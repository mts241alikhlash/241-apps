<script setup lang="ts">
import { computed, h, ref, useId } from 'vue'
import { Copy, Filter, Plus } from '@lucide/vue'
import {
  ActionCell,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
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
import {
  ENTITY_SOURCE_LABELS,
  LAYOUT_TYPE_LABELS,
} from '../config/placeholders'
import type {
  LetterCategory,
  LetterLayoutType,
  LetterTemplate,
} from '../services/templatesService'

const props = defineProps<{
  templates: LetterTemplate[]
  categories: LetterCategory[]
  isLoading: boolean
  isError: boolean
  canManage: boolean
  deleteTemplate: (template: LetterTemplate) => Promise<unknown>
}>()

const emit = defineEmits<{
  add: []
  edit: [template: LetterTemplate]
  duplicate: [template: LetterTemplate]
  retry: []
}>()

const categoryFilter = ref<string>('ALL')
const layoutFilter = ref<'ALL' | LetterLayoutType>('ALL')
const search = ref('')
const filterOpen = ref(false)

const categoryFilterId = useId()
const layoutFilterId = useId()

const categoriesById = computed(
  () => new Map(props.categories.map((cat) => [cat.id, cat])),
)

function categoryLabel(categoryId: string): string {
  const cat = categoriesById.value.get(categoryId)
  return cat ? `${cat.code} — ${cat.name}` : '-'
}

const filteredTemplates = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return props.templates.filter((item) => {
    if (
      categoryFilter.value !== 'ALL' &&
      item.categoryId !== categoryFilter.value
    ) {
      return false
    }
    if (
      layoutFilter.value !== 'ALL' &&
      item.layoutType !== layoutFilter.value
    ) {
      return false
    }
    if (!keyword) return true
    return (
      item.name.toLocaleLowerCase('id').includes(keyword) ||
      item.defaultSubject.toLocaleLowerCase('id').includes(keyword)
    )
  })
})

const activeFiltersCount = computed(() => {
  let count = 0
  if (categoryFilter.value !== 'ALL') count += 1
  if (layoutFilter.value !== 'ALL') count += 1
  return count
})

function resetFilters(): void {
  categoryFilter.value = 'ALL'
  layoutFilter.value = 'ALL'
  search.value = ''
}

function handleCategoryFilterChange(value: AcceptableValue): void {
  if (typeof value === 'string') categoryFilter.value = value
}

function handleLayoutFilterChange(value: AcceptableValue): void {
  if (value === 'ALL' || value === 'FORMAL_LETTER' || value === 'DECREE') {
    layoutFilter.value = value
  }
}

const columns = computed<TableColumn<LetterTemplate>[]>(() => {
  const base: TableColumn<LetterTemplate>[] = [
    {
      accessorKey: 'name',
      header: 'Nama Template',
      meta: {
        strong: true,
        mobile: 'title',
      },
    },
    {
      accessorFn: (row) => categoryLabel(row.categoryId),
      id: 'category',
      header: 'Kategori',
      meta: {
        mobileLabel: 'Kategori',
        mobileValue: (row: LetterTemplate) => categoryLabel(row.categoryId),
      },
    },
    {
      accessorKey: 'layoutType',
      header: 'Tata Letak',
      meta: {
        align: 'center',
        mobileLabel: 'Tata Letak',
        mobileValue: (row: LetterTemplate) =>
          LAYOUT_TYPE_LABELS[row.layoutType],
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant: row.original.layoutType === 'DECREE' ? 'info' : 'outline',
          },
          () => LAYOUT_TYPE_LABELS[row.original.layoutType],
        ),
    },
    {
      accessorKey: 'entitySource',
      header: 'Sumber Entitas',
      meta: {
        mobileLabel: 'Sumber Entitas',
        mobileValue: (row: LetterTemplate) =>
          ENTITY_SOURCE_LABELS[row.entitySource],
      },
      cell: ({ row }) => ENTITY_SOURCE_LABELS[row.original.entitySource],
    },
    {
      accessorKey: 'hasAppendix',
      header: 'Lampiran',
      meta: {
        align: 'center',
        mobileLabel: 'Lampiran',
        mobileValue: (row: LetterTemplate) =>
          row.hasAppendix ? 'Ya' : 'Tidak',
      },
      cell: ({ row }) => (row.original.hasAppendix ? 'Ya' : 'Tidak'),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: LetterTemplate) =>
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
          'data-testid': 'template-actions-cell',
          'data-template-id': row.original.id,
          editLabel: 'Ubah',
          deleteLabel: 'Hapus',
          deleteTitle: `Hapus Template ${row.original.name}?`,
          deleteDescription:
            'Template yang dihapus tidak akan tampil di pilihan penyusunan surat baru.',
          items: [
            {
              label: 'Duplikat',
              icon: Copy,
              onClick: () => emit('duplicate', row.original),
            },
          ],
          onEdit: () => emit('edit', row.original),
          onDelete: (payload: {
            closeAlert: () => void
            setLoading: (state: boolean) => void
          }) =>
            runDeleteAction(payload, () => props.deleteTemplate(row.original)),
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
      <AlertTitle>Gagal memuat daftar template</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil data template surat.</span>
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
      :data="filteredTemplates"
      :is-loading="isLoading"
      :page-size="25"
      item-label="template"
    >
      <template #filters>
        <FloatingLabelField
          label="Kategori"
          :for="categoryFilterId"
          class="w-fit min-w-40"
          floating
        >
          <Select
            :model-value="categoryFilter"
            @update:model-value="handleCategoryFilterChange"
          >
            <SelectTrigger
              :id="categoryFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kategori</SelectItem>
              <SelectItem
                v-for="cat in categories"
                :key="cat.id"
                :value="cat.id"
              >
                {{ cat.code }} — {{ cat.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Tata Letak"
          :for="layoutFilterId"
          class="w-fit min-w-36"
          floating
        >
          <Select
            :model-value="layoutFilter"
            @update:model-value="handleLayoutFilterChange"
          >
            <SelectTrigger
              :id="layoutFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Tata Letak</SelectItem>
              <SelectItem
                v-for="(label, key) in LAYOUT_TYPE_LABELS"
                :key="key"
                :value="key"
              >
                {{ label }}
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
          data-testid="add-template-button"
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
          label="Cari nama atau perihal template"
        />
      </template>

      <template #mobile-filter>
        <Button
          type="button"
          variant="outline"
          class="relative shrink-0"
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
          label="Cari nama atau perihal template"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            activeFiltersCount || search
              ? 'Tidak ada template yang sesuai dengan filter.'
              : 'Belum ada template surat yang terdaftar.'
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

    <Dialog v-model:open="filterOpen">
      <DialogContent size="md">
        <DialogHeader standard>
          <DialogTitle>Filter Template Surat</DialogTitle>
          <DialogDescription>
            Saring template berdasarkan kategori dan tata letak surat.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-3">
          <FloatingLabelField
            label="Kategori"
            floating
          >
            <Select
              :model-value="categoryFilter"
              @update:model-value="handleCategoryFilterChange"
            >
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Kategori</SelectItem>
                <SelectItem
                  v-for="cat in categories"
                  :key="cat.id"
                  :value="cat.id"
                >
                  {{ cat.code }} — {{ cat.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            label="Tata Letak"
            floating
          >
            <Select
              :model-value="layoutFilter"
              @update:model-value="handleLayoutFilterChange"
            >
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Tata Letak</SelectItem>
                <SelectItem
                  v-for="(label, key) in LAYOUT_TYPE_LABELS"
                  :key="key"
                  :value="key"
                >
                  {{ label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>
        </DialogBody>
        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            @click="resetFilters"
          >
            Atur Ulang
          </Button>
          <Button
            type="button"
            @click="filterOpen = false"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
