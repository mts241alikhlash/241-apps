<script setup lang="ts">
import { computed, h, ref, useId } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Filter, Plus, RefreshCw } from '@lucide/vue'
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
import { toast } from 'vue-sonner'
import { formatGregorianDate } from '@/features/correspondence/outgoing/utils/hijriDate'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import type { TableColumn } from '@/shared/types/table'
import IncomingFormDialog from '../components/IncomingFormDialog.vue'
import { useIncomingLetters } from '../composables/useIncomingLetters'
import {
  DISPOSITION_FILTER_LABELS,
  formatAgendaNumber,
  INCOMING_URGENCY_LABELS,
  INCOMING_URGENCY_VARIANTS,
  summarizeDispositionStatus,
} from '../schemas/incomingSchemas'
import type {
  CreateIncomingLetterPayload,
  DispositionStatusFilter,
  IncomingLetter,
  IncomingLetterUrgency,
  UpdateIncomingLetterPayload,
} from '../services/incomingService'

const router = useRouter()

const {
  canCreate,
  canUpdate,
  canDelete,
  page,
  pageSize,
  yearFilter,
  yearOptions,
  urgencyFilter,
  dispositionStatusFilter,
  search,
  sort,
  setPage,
  setPageSize,
  setYearFilter,
  setUrgencyFilter,
  setDispositionStatusFilter,
  setSearch,
  setSort,
  resetFilters,
  letters,
  meta,
  isLoading,
  isError,
  refetch,
  createMutation,
  updateMutation,
  uploadFileMutation,
  deleteMutation,
  downloadFile,
} = useIncomingLetters()

const filterOpen = ref(false)
const yearFilterId = useId()
const urgencyFilterId = useId()
const dispositionFilterId = useId()

const formDialogOpen = ref(false)
const editingLetter = ref<IncomingLetter | null>(null)
const formError = ref<string | null>(null)

const isSubmitting = computed(
  () =>
    createMutation.isPending.value ||
    updateMutation.isPending.value ||
    uploadFileMutation.isPending.value,
)

const activeFiltersCount = computed(() => {
  let count = 0
  if (yearFilter.value !== 'ALL') count += 1
  if (urgencyFilter.value !== 'ALL') count += 1
  if (dispositionStatusFilter.value !== 'ALL') count += 1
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

function handleUrgencyFilterChange(value: AcceptableValue): void {
  if (
    value === 'ALL' ||
    value === 'NORMAL' ||
    value === 'IMPORTANT' ||
    value === 'URGENT'
  ) {
    setUrgencyFilter(value)
  }
}

function handleDispositionFilterChange(value: AcceptableValue): void {
  if (
    value === 'ALL' ||
    value === 'NONE' ||
    value === 'PENDING' ||
    value === 'IN_PROGRESS' ||
    value === 'DONE'
  ) {
    setDispositionStatusFilter(value)
  }
}

function openLetter(letter: IncomingLetter): void {
  void router.push(`/incoming/${letter.id}`)
}

function openCreateDialog(): void {
  editingLetter.value = null
  formError.value = null
  formDialogOpen.value = true
}

function openEditDialog(letter: IncomingLetter): void {
  editingLetter.value = letter
  formError.value = null
  formDialogOpen.value = true
}

function uploadScanAfterSave(
  letter: IncomingLetter,
  file: File,
  partialMessage: string,
): void {
  uploadFileMutation.mutate(
    { id: letter.id, file },
    {
      onSuccess: () => {
        formDialogOpen.value = false
        toast.success('Surat masuk dan berkas scan berhasil disimpan.')
      },
      onError: (uploadError) => {
        editingLetter.value = letter
        formError.value = extractCorrespondenceError(
          uploadError,
          partialMessage,
        )
        toast.error(formError.value)
      },
    },
  )
}

function handleCreateSubmit(payload: {
  data: CreateIncomingLetterPayload
  file: File | null
}): void {
  formError.value = null
  createMutation.mutate(payload.data, {
    onSuccess: (created) => {
      if (!payload.file || !canUpdate.value) {
        formDialogOpen.value = false
        toast.success('Surat masuk berhasil dicatat.')
        return
      }
      uploadScanAfterSave(
        created,
        payload.file,
        'Surat masuk sudah tercatat, tetapi unggah berkas scan gagal. Klik Simpan untuk mengunggah ulang.',
      )
    },
    onError: (error) => {
      formError.value = extractCorrespondenceError(
        error,
        'Gagal mencatat surat masuk.',
      )
    },
  })
}

function handleUpdateSubmit(payload: {
  id: string
  data: UpdateIncomingLetterPayload
  file: File | null
}): void {
  formError.value = null
  updateMutation.mutate(
    { id: payload.id, payload: payload.data },
    {
      onSuccess: (updated) => {
        if (!payload.file || !canUpdate.value) {
          formDialogOpen.value = false
          toast.success('Surat masuk berhasil diperbarui.')
          return
        }
        uploadScanAfterSave(
          updated,
          payload.file,
          'Data surat masuk tersimpan, tetapi unggah berkas scan gagal. Silakan coba lagi.',
        )
      },
      onError: (error) => {
        formError.value = extractCorrespondenceError(
          error,
          'Gagal memperbarui surat masuk.',
        )
      },
    },
  )
}

function handleRowDelete(
  id: string,
  payload: { closeAlert: () => void; setLoading: (state: boolean) => void },
): void {
  payload.setLoading(true)
  deleteMutation.mutate(id, {
    onSuccess: () => {
      payload.setLoading(false)
      payload.closeAlert()
    },
    onError: () => {
      payload.setLoading(false)
    },
  })
}

function buildRowItems(row: IncomingLetter) {
  const items: {
    label: string
    icon?: typeof Download
    onClick: () => void
  }[] = []

  if (row.fileStorageKey) {
    items.push({
      label: 'Unduh Scan',
      icon: Download,
      onClick: () => {
        void downloadFile(row)
      },
    })
  }

  return items
}

const columns = computed<TableColumn<IncomingLetter>[]>(() => [
  {
    id: 'agendaNumber',
    accessorKey: 'agendaNumber',
    header: 'No. Agenda',
    meta: {
      sortable: true,
      mobileLabel: 'No. Agenda',
      mobileValue: (row) =>
        formatAgendaNumber(row.agendaYear, row.agendaNumber),
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'tabular-nums' },
        formatAgendaNumber(row.original.agendaYear, row.original.agendaNumber),
      ),
  },
  {
    id: 'receivedDate',
    accessorKey: 'receivedDate',
    header: 'Tgl. Terima',
    meta: {
      sortable: true,
      mobileLabel: 'Tgl. Terima',
      mobileValue: (row) => formatGregorianDate(row.receivedDate),
    },
    cell: ({ row }) => formatGregorianDate(row.original.receivedDate),
  },
  {
    accessorKey: 'originLetterNumber',
    header: 'Nomor Surat Asal',
    enableSorting: false,
    meta: {
      mobileLabel: 'Nomor Surat Asal',
      mobileValue: (row) => row.originLetterNumber,
    },
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums' }, row.original.originLetterNumber),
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
    cell: ({ row }) => row.original.subject,
  },
  {
    accessorKey: 'senderName',
    header: 'Pengirim',
    enableSorting: false,
    meta: {
      mobileLabel: 'Pengirim',
    },
  },
  {
    accessorKey: 'urgency',
    header: 'Sifat',
    enableSorting: false,
    meta: {
      align: 'center',
      mobileLabel: 'Sifat',
      mobileValue: (row) => INCOMING_URGENCY_LABELS[row.urgency],
    },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: INCOMING_URGENCY_VARIANTS[row.original.urgency] },
        () => INCOMING_URGENCY_LABELS[row.original.urgency],
      ),
  },
  {
    id: 'dispositions',
    header: 'Disposisi',
    enableSorting: false,
    meta: {
      align: 'center',
      mobileLabel: 'Disposisi',
      mobileValue: (row) => summarizeDispositionStatus(row.dispositions).label,
    },
    cell: ({ row }) => {
      const summary = summarizeDispositionStatus(row.original.dispositions)
      return h(Badge, { variant: summary.variant }, () => summary.label)
    },
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        'data-testid': 'incoming-actions-cell',
        'data-letter-id': row.original.id,
        viewLabel: 'Detail',
        editLabel: 'Ubah',
        hideEdit: !canUpdate.value,
        hideDelete: !canDelete.value,
        deleteLabel: 'Hapus',
        deleteTitle: `Hapus Surat Masuk ${row.original.subject}?`,
        deleteDescription:
          'Surat masuk beserta disposisinya akan dihapus dan tidak dapat dipulihkan.',
        items: buildRowItems(row.original),
        onView: () => openLetter(row.original),
        onEdit: () => openEditDialog(row.original),
        onDelete: (payload: {
          closeAlert: () => void
          setLoading: (state: boolean) => void
        }) => handleRowDelete(row.original.id, payload),
      }),
  },
])

const URGENCY_OPTIONS = Object.entries(INCOMING_URGENCY_LABELS) as [
  IncomingLetterUrgency,
  string,
][]
const DISPOSITION_OPTIONS = Object.entries(DISPOSITION_FILTER_LABELS) as [
  DispositionStatusFilter,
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
      <AlertTitle>Gagal memuat daftar surat masuk</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil arsip surat masuk.</span>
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
      item-label="surat masuk"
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
          label="Sifat"
          :for="urgencyFilterId"
          class="w-fit min-w-32"
          floating
        >
          <Select
            :model-value="urgencyFilter"
            @update:model-value="handleUrgencyFilterChange"
          >
            <SelectTrigger
              :id="urgencyFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Sifat</SelectItem>
              <SelectItem
                v-for="[key, label] in URGENCY_OPTIONS"
                :key="key"
                :value="key"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Disposisi"
          :for="dispositionFilterId"
          class="w-fit min-w-40"
          floating
        >
          <Select
            :model-value="dispositionStatusFilter"
            @update:model-value="handleDispositionFilterChange"
          >
            <SelectTrigger
              :id="dispositionFilterId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Disposisi</SelectItem>
              <SelectItem
                v-for="[key, label] in DISPOSITION_OPTIONS"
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
          data-testid="add-incoming-button"
          @click="openCreateDialog"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </template>

      <template #header-right>
        <SearchInput
          :model-value="search"
          class="sm:w-44"
          label="Cari nomor, perihal, atau pengirim"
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
          label="Cari nomor, perihal, atau pengirim"
          @update:model-value="(val) => setSearch(val ?? '')"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            activeFiltersCount || search
              ? 'Tidak ada surat masuk yang sesuai dengan filter.'
              : 'Belum ada surat masuk yang tercatat.'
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
          <DialogTitle>Filter Surat Masuk</DialogTitle>
          <DialogDescription>
            Saring daftar surat masuk berdasarkan tahun, sifat, dan status
            disposisi.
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
            label="Sifat"
            floating
          >
            <Select
              :model-value="urgencyFilter"
              @update:model-value="handleUrgencyFilterChange"
            >
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Sifat</SelectItem>
                <SelectItem
                  v-for="[key, label] in URGENCY_OPTIONS"
                  :key="key"
                  :value="key"
                >
                  {{ label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

          <FloatingLabelField
            label="Disposisi"
            floating
          >
            <Select
              :model-value="dispositionStatusFilter"
              @update:model-value="handleDispositionFilterChange"
            >
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Disposisi</SelectItem>
                <SelectItem
                  v-for="[key, label] in DISPOSITION_OPTIONS"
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

    <IncomingFormDialog
      v-model:open="formDialogOpen"
      :editing="editingLetter"
      :submitting="isSubmitting"
      :error-message="formError"
      :can-upload-file="canUpdate"
      @create="handleCreateSubmit"
      @update="handleUpdateSubmit"
    />
  </div>
</template>
