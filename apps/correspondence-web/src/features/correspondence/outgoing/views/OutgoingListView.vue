<script setup lang="ts">
import { computed, h, ref, useId } from 'vue'
import { useRouter } from 'vue-router'
import {
  Ban,
  Copy,
  Download,
  Filter,
  Hash,
  Plus,
  Printer,
  RefreshCw,
  Send,
  Upload,
} from '@lucide/vue'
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
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import { runDeleteAction } from '@/shared/api/rowDelete'
import type { TableColumn } from '@/shared/types/table'
import ExternalUploadDialog from '../components/ExternalUploadDialog.vue'
import ReserveNumberDialog from '../components/ReserveNumberDialog.vue'
import UploadScanDialog from '../components/UploadScanDialog.vue'
import VoidLetterDialog from '../components/VoidLetterDialog.vue'
import { useOutgoingLetters } from '../composables/useOutgoingLetters'
import {
  OUTGOING_STATUS_LABELS,
  OUTGOING_STATUS_VARIANTS,
} from '../schemas/outgoingSchemas'
import type {
  CreateOutgoingLetterPayload,
  OutgoingLetter,
  OutgoingLetterStatus,
  ReserveOutgoingLetterPayload,
} from '../services/outgoingService'
import { formatGregorianDate } from '../utils/hijriDate'

const router = useRouter()

const {
  canCreate,
  canUpdate,
  canDelete,
  canVoid,
  page,
  pageSize,
  yearFilter,
  yearOptions,
  categoryFilter,
  statusFilter,
  search,
  sort,
  setPage,
  setPageSize,
  setYearFilter,
  setCategoryFilter,
  setStatusFilter,
  setSearch,
  setSort,
  resetFilters,
  letters,
  meta,
  isLoading,
  isError,
  refetch,
  categories,
  setting,
  reserveMutation,
  createExternalMutation,
  issueMutation,
  voidMutation,
  duplicateMutation,
  deleteMutation,
  uploadArchiveMutation,
  downloadArchive,
} = useOutgoingLetters()

const filterOpen = ref(false)
const yearFilterId = useId()
const categoryFilterId = useId()
const statusFilterId = useId()

const reserveDialogOpen = ref(false)
const reserveError = ref<string | null>(null)
const reservedLetter = ref<OutgoingLetter | null>(null)

const externalDialogOpen = ref(false)
const externalError = ref<string | null>(null)

const uploadScanOpen = ref(false)
const uploadScanLetter = ref<OutgoingLetter | null>(null)
const uploadScanError = ref<string | null>(null)

const voidDialogOpen = ref(false)
const voidTargetLetter = ref<OutgoingLetter | null>(null)
const voidError = ref<string | null>(null)

const categoriesById = computed(
  () => new Map(categories.value.map((cat) => [cat.id, cat])),
)

function categoryLabel(categoryId: string): string {
  const cat = categoriesById.value.get(categoryId)
  return cat ? `${cat.code} — ${cat.name}` : '-'
}

const activeFiltersCount = computed(() => {
  let count = 0
  if (yearFilter.value !== 'ALL') count += 1
  if (categoryFilter.value !== 'ALL') count += 1
  if (statusFilter.value !== 'ALL') count += 1
  return count
})

function handleYearFilterChange(value: AcceptableValue): void {
  if (value === 'ALL') {
    setYearFilter('ALL')
    return
  }
  const parsed = Number(value)
  if (Number.isInteger(parsed) && parsed >= 2000) {
    setYearFilter(parsed)
  }
}

function handleCategoryFilterChange(value: AcceptableValue): void {
  if (typeof value === 'string') {
    setCategoryFilter(value)
  }
}

function handleStatusFilterChange(value: AcceptableValue): void {
  if (
    value === 'ALL' ||
    value === 'DRAFT' ||
    value === 'RESERVED' ||
    value === 'ISSUED' ||
    value === 'VOID'
  ) {
    setStatusFilter(value)
  }
}

function goToNew(): void {
  void router.push('/outgoing/new')
}

function openLetter(letter: OutgoingLetter): void {
  void router.push(`/outgoing/${letter.id}`)
}

function openPrint(letter: OutgoingLetter): void {
  void router.push(`/outgoing/${letter.id}/print`)
}

function openReserveDialog(): void {
  reserveError.value = null
  reservedLetter.value = null
  reserveDialogOpen.value = true
}

function openExternalDialog(): void {
  externalError.value = null
  externalDialogOpen.value = true
}

function openUploadScanDialog(letter: OutgoingLetter): void {
  uploadScanLetter.value = letter
  uploadScanError.value = null
  uploadScanOpen.value = true
}

function openVoidDialog(letter: OutgoingLetter): void {
  voidTargetLetter.value = letter
  voidError.value = null
  voidDialogOpen.value = true
}

async function handleReserveSubmit(
  payload: ReserveOutgoingLetterPayload,
): Promise<void> {
  reserveError.value = null
  try {
    const result = await reserveMutation.mutateAsync(payload)
    reservedLetter.value = result
  } catch (error: unknown) {
    reserveError.value = extractCorrespondenceError(
      error,
      'Gagal memesan nomor surat.',
    )
  }
}

function handleOpenReservedEditor(id: string): void {
  reserveDialogOpen.value = false
  void router.push(`/outgoing/${id}`)
}

async function handleExternalSubmit(payload: {
  data: CreateOutgoingLetterPayload
  archiveFile: File | null
}): Promise<void> {
  externalError.value = null
  try {
    await createExternalMutation.mutateAsync({
      payload: payload.data,
      archiveFile: payload.archiveFile,
    })
    externalDialogOpen.value = false
  } catch (error: unknown) {
    externalError.value = extractCorrespondenceError(
      error,
      'Gagal menyimpan arsip surat eksternal.',
    )
  }
}

async function handleUploadScanSubmit(payload: {
  id: string
  file: File
}): Promise<void> {
  uploadScanError.value = null
  try {
    await uploadArchiveMutation.mutateAsync(payload)
    uploadScanOpen.value = false
  } catch (error: unknown) {
    uploadScanError.value = extractCorrespondenceError(
      error,
      'Gagal mengunggah berkas scan arsip.',
    )
  }
}

async function handleVoidSubmit(payload: {
  id: string
  voidReason: string
}): Promise<void> {
  voidError.value = null
  try {
    await voidMutation.mutateAsync({
      id: payload.id,
      payload: { voidReason: payload.voidReason },
    })
    voidDialogOpen.value = false
  } catch (error: unknown) {
    voidError.value = extractCorrespondenceError(
      error,
      'Gagal membatalkan surat keluar.',
    )
  }
}

async function handleDuplicate(letter: OutgoingLetter): Promise<void> {
  try {
    const duplicated = await duplicateMutation.mutateAsync(letter.id)
    void router.push(`/outgoing/${duplicated.id}`)
  } catch {
    return
  }
}

function buildRowItems(row: OutgoingLetter) {
  const items: {
    label: string
    icon?: typeof Printer
    destructive?: boolean
    onClick: () => void
  }[] = []

  if (row.mode !== 'RESERVED_ONLY') {
    items.push({
      label: 'Pratinjau / Cetak A4',
      icon: Printer,
      onClick: () => openPrint(row),
    })
  }

  if (
    canCreate.value &&
    row.mode !== 'RESERVED_ONLY' &&
    (row.status === 'DRAFT' || row.status === 'RESERVED')
  ) {
    items.push({
      label: 'Terbitkan',
      icon: Send,
      onClick: () => {
        issueMutation.mutate(row.id)
      },
    })
  }

  if (row.archiveFileStorageKey) {
    items.push({
      label: 'Unduh Arsip Scan',
      icon: Download,
      onClick: () => {
        void downloadArchive(row)
      },
    })
  }

  if (canUpdate.value && row.status !== 'VOID') {
    items.push({
      label: row.archiveFileStorageKey
        ? 'Ganti Berkas Scan'
        : 'Unggah Berkas Scan',
      icon: Upload,
      onClick: () => openUploadScanDialog(row),
    })
  }

  if (canCreate.value) {
    items.push({
      label: 'Duplikat ke Draf',
      icon: Copy,
      onClick: () => {
        void handleDuplicate(row)
      },
    })
  }

  if (canVoid.value && (row.status === 'RESERVED' || row.status === 'ISSUED')) {
    items.push({
      label: 'Batalkan (Void)',
      icon: Ban,
      destructive: true,
      onClick: () => openVoidDialog(row),
    })
  }

  return items
}

const columns = computed<TableColumn<OutgoingLetter>[]>(() => [
  {
    id: 'letterNumber',
    accessorKey: 'letterNumber',
    header: 'Nomor Surat',
    meta: {
      sortable: true,
      mobileLabel: 'Nomor Surat',
      mobileValue: (row) => row.letterNumber || 'Belum Terbit',
    },
    cell: ({ row }) =>
      row.original.letterNumber
        ? h('span', { class: 'tabular-nums' }, row.original.letterNumber)
        : h('span', { class: 'text-muted-foreground' }, 'Belum Terbit'),
  },
  {
    id: 'letterDate',
    accessorKey: 'letterDate',
    header: 'Tanggal',
    meta: {
      sortable: true,
      mobileLabel: 'Tanggal',
      mobileValue: (row) => formatGregorianDate(row.letterDate),
    },
    cell: ({ row }) => formatGregorianDate(row.original.letterDate),
  },
  {
    accessorKey: 'subject',
    header: 'Perihal',
    enableSorting: false,
    meta: {
      strong: true,
      truncate: true,
      mobile: 'title',
      title: (row) => row.subject,
    },
    cell: ({ row }) => row.original.subject || '(Tanpa Perihal)',
  },
  {
    id: 'category',
    accessorFn: (row) => categoryLabel(row.categoryId),
    header: 'Kategori',
    enableSorting: false,
    meta: {
      mobileLabel: 'Kategori',
      mobileValue: (row) => categoryLabel(row.categoryId),
    },
  },
  {
    accessorKey: 'recipientSummary',
    header: 'Tujuan',
    enableSorting: false,
    meta: {
      mobileLabel: 'Tujuan',
      mobileValue: (row) => row.recipientSummary || '-',
    },
    cell: ({ row }) => row.original.recipientSummary || '-',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    enableSorting: false,
    meta: {
      align: 'center',
      mobileLabel: 'Status',
      mobileValue: (row) => OUTGOING_STATUS_LABELS[row.status],
    },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: OUTGOING_STATUS_VARIANTS[row.original.status] },
        () => OUTGOING_STATUS_LABELS[row.original.status],
      ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) => {
      const canEditRow =
        canUpdate.value &&
        (row.original.status === 'DRAFT' || row.original.status === 'RESERVED')
      const canDeleteRow = canDelete.value && row.original.status === 'DRAFT'
      return h(ActionCell, {
        'data-testid': 'outgoing-actions-cell',
        'data-letter-id': row.original.id,
        editLabel: 'Ubah',
        viewLabel: canEditRow ? undefined : 'Detail',
        hideEdit: !canEditRow,
        hideDelete: !canDeleteRow,
        deleteLabel: 'Hapus',
        deleteTitle: `Hapus Draf ${row.original.subject || 'Surat'}?`,
        deleteDescription:
          'Draf surat keluar ini akan dihapus dan tidak dapat dipulihkan.',
        items: buildRowItems(row.original),
        onView: () => openLetter(row.original),
        onEdit: () => openLetter(row.original),
        onDelete: (payload: {
          closeAlert: () => void
          setLoading: (state: boolean) => void
        }) =>
          runDeleteAction(payload, () =>
            deleteMutation.mutateAsync(row.original.id),
          ),
      })
    },
  },
])

const STATUS_OPTIONS = Object.entries(OUTGOING_STATUS_LABELS) as [
  OutgoingLetterStatus,
  string,
][]
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat daftar surat keluar</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil arsip surat keluar.</span>
        <Button
          type="button"
          variant="outline"
          @click="() => void refetch()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <DataTable
      v-else
      mobile="cards"
      :columns="columns"
      :data="letters"
      :total-items="meta.total"
      :page="page"
      :page-size="pageSize"
      :sort="sort"
      :is-loading="isLoading"
      :row-clickable="() => true"
      item-label="surat keluar"
      @update:page="setPage"
      @update:page-size="setPageSize"
      @update:sort="setSort"
      @row-click="openLetter"
    >
      <template #filters>
        <FloatingLabelField
          label="Tahun"
          :for="yearFilterId"
          class="w-fit min-w-28"
          floating
        >
          <Select
            :model-value="String(yearFilter)"
            @update:model-value="handleYearFilterChange"
          >
            <SelectTrigger
              :id="yearFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Tahun</SelectItem>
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
          label="Status"
          :for="statusFilterId"
          class="w-fit min-w-36"
          floating
        >
          <Select
            :model-value="statusFilter"
            @update:model-value="handleStatusFilterChange"
          >
            <SelectTrigger
              :id="statusFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem
                v-for="[key, label] in STATUS_OPTIONS"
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
        v-if="canCreate"
        #header-left
      >
        <Button
          type="button"
          data-testid="add-outgoing-button"
          @click="goToNew"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid="reserve-number-button"
          @click="openReserveDialog"
        >
          <Hash aria-hidden="true" />
          Reservasi Nomor
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid="external-upload-button"
          @click="openExternalDialog"
        >
          <Upload aria-hidden="true" />
          Arsip Eksternal
        </Button>
      </template>

      <template #header-right>
        <SearchInput
          :model-value="search"
          class="sm:w-44"
          label="Cari nomor, perihal, atau tujuan"
          @update:model-value="(val) => setSearch(val ?? '')"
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
          :model-value="search"
          class="w-full"
          label="Cari nomor, perihal, atau tujuan"
          @update:model-value="(val) => setSearch(val ?? '')"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            activeFiltersCount || search
              ? 'Tidak ada surat keluar yang sesuai dengan filter.'
              : 'Belum ada surat keluar yang tercatat.'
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
          <DialogTitle>Filter Surat Keluar</DialogTitle>
          <DialogDescription>
            Saring daftar surat keluar berdasarkan tahun, kategori, dan status.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-3">
          <FloatingLabelField
            label="Tahun"
            floating
          >
            <Select
              :model-value="String(yearFilter)"
              @update:model-value="handleYearFilterChange"
            >
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Tahun</SelectItem>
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
            label="Status"
            floating
          >
            <Select
              :model-value="statusFilter"
              @update:model-value="handleStatusFilterChange"
            >
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem
                  v-for="[key, label] in STATUS_OPTIONS"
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

    <ReserveNumberDialog
      v-model:open="reserveDialogOpen"
      :categories="categories"
      :default-city="setting?.defaultCity ?? 'Bandung'"
      :submitting="reserveMutation.isPending.value"
      :error-message="reserveError"
      :reserved-letter="reservedLetter"
      @submit="handleReserveSubmit"
      @open-editor="handleOpenReservedEditor"
    />

    <ExternalUploadDialog
      v-model:open="externalDialogOpen"
      :categories="categories"
      :default-city="setting?.defaultCity ?? 'Bandung'"
      :submitting="createExternalMutation.isPending.value"
      :error-message="externalError"
      @submit="handleExternalSubmit"
    />

    <UploadScanDialog
      v-model:open="uploadScanOpen"
      :letter="uploadScanLetter"
      :submitting="uploadArchiveMutation.isPending.value"
      :error-message="uploadScanError"
      @submit="handleUploadScanSubmit"
    />

    <VoidLetterDialog
      v-model:open="voidDialogOpen"
      :letter="voidTargetLetter"
      :submitting="voidMutation.isPending.value"
      :error-message="voidError"
      @submit="handleVoidSubmit"
    />
  </div>
</template>
