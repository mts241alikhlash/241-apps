<script setup lang="ts">
import { computed, h, ref, useId } from 'vue'
import { Download, Eye, Filter, RefreshCw } from '@lucide/vue'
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
import DispositionStatusDialog from '@/features/correspondence/incoming/components/DispositionStatusDialog.vue'
import {
  DISPOSITION_STATUS_LABELS,
  DISPOSITION_STATUS_VARIANTS,
  formatAgendaNumber,
  INCOMING_URGENCY_LABELS,
  INCOMING_URGENCY_VARIANTS,
} from '@/features/correspondence/incoming/schemas/incomingSchemas'
import type { UpdateDispositionPayload } from '@/features/correspondence/incoming/services/incomingService'
import { formatGregorianDate } from '@/features/correspondence/outgoing/utils/hijriDate'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import type { TableColumn } from '@/shared/types/table'
import MyDispositionDetailDialog from '../components/MyDispositionDetailDialog.vue'
import {
  hasMyDispositionAttachment,
  useMyDispositions,
} from '../composables/useMyDispositions'
import type {
  DispositionStatus,
  MyDisposition,
} from '../services/myDispositionsService'

const {
  canUpdateOwn,
  page,
  pageSize,
  statusFilter,
  search,
  setPage,
  setPageSize,
  setStatusFilter,
  setSearch,
  resetFilters,
  dispositions,
  meta,
  isLoading,
  isError,
  refetch,
  scanUrl,
  scanLoading,
  scanError,
  reloadScan,
  openScanPreview,
  closeScanPreview,
  downloadIncomingFile,
  updateStatusMutation,
} = useMyDispositions()

const filterOpen = ref(false)
const statusFilterId = useId()

const detailDialogOpen = ref(false)
const detailTarget = ref<MyDisposition | null>(null)

const statusDialogOpen = ref(false)
const statusTarget = ref<MyDisposition | null>(null)
const statusError = ref<string | null>(null)

const activeFiltersCount = computed(() =>
  statusFilter.value !== 'ALL' ? 1 : 0,
)

function handleStatusFilterChange(value: AcceptableValue): void {
  if (
    value === 'ALL' ||
    value === 'PENDING' ||
    value === 'IN_PROGRESS' ||
    value === 'DONE'
  ) {
    setStatusFilter(value)
  }
}

function openDetail(item: MyDisposition): void {
  detailTarget.value = item
  detailDialogOpen.value = true
  openScanPreview(item)
}

function handleDetailDialogToggle(open: boolean): void {
  detailDialogOpen.value = open
  if (!open) {
    detailTarget.value = null
    closeScanPreview()
  }
}

function openStatusDialog(item: MyDisposition): void {
  if (!canUpdateOwn.value) return
  statusTarget.value = item
  statusError.value = null
  statusDialogOpen.value = true
}

function openStatusFromDetail(item: MyDisposition): void {
  handleDetailDialogToggle(false)
  openStatusDialog(item)
}

function handleUpdateStatus(payload: {
  id: string
  data: UpdateDispositionPayload
}): void {
  statusError.value = null
  updateStatusMutation.mutate(
    { id: payload.id, payload: payload.data },
    {
      onSuccess: (updated) => {
        if (detailTarget.value?.id === updated.id) {
          detailTarget.value = updated
        }
        statusDialogOpen.value = false
      },
      onError: (error) => {
        statusError.value = extractCorrespondenceError(
          error,
          'Gagal memperbarui status disposisi.',
        )
      },
    },
  )
}

function buildRowItems(row: MyDisposition) {
  const items: {
    label: string
    icon?: typeof Download
    onClick: () => void
  }[] = []

  if (hasMyDispositionAttachment(row)) {
    items.push(
      {
        label: 'Lihat Scan',
        icon: Eye,
        onClick: () => openDetail(row),
      },
      {
        label: 'Unduh Scan',
        icon: Download,
        onClick: () => {
          void downloadIncomingFile(row)
        },
      },
    )
  }

  return items
}

const columns = computed<TableColumn<MyDisposition>[]>(() => [
  {
    id: 'agendaNumber',
    header: 'No. Agenda',
    enableSorting: false,
    meta: {
      mobileLabel: 'No. Agenda',
      mobileValue: (row) =>
        formatAgendaNumber(
          row.incomingLetter.agendaYear,
          row.incomingLetter.agendaNumber,
        ),
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'tabular-nums' },
        formatAgendaNumber(
          row.original.incomingLetter.agendaYear,
          row.original.incomingLetter.agendaNumber,
        ),
      ),
  },
  {
    id: 'receivedDate',
    header: 'Tgl. Terima',
    enableSorting: false,
    meta: {
      mobileLabel: 'Tgl. Terima',
      mobileValue: (row) =>
        formatGregorianDate(row.incomingLetter.receivedDate),
    },
    cell: ({ row }) =>
      formatGregorianDate(row.original.incomingLetter.receivedDate),
  },
  {
    id: 'originLetterNumber',
    header: 'No. Surat Asal',
    enableSorting: false,
    meta: {
      mobileLabel: 'No. Surat Asal',
      mobileValue: (row) => row.incomingLetter.originLetterNumber,
    },
    cell: ({ row }) =>
      h(
        'span',
        { class: 'tabular-nums' },
        row.original.incomingLetter.originLetterNumber,
      ),
  },
  {
    id: 'subject',
    header: 'Perihal',
    enableSorting: false,
    meta: {
      strong: true,
      truncate: true,
      mobile: 'title',
      title: (row) => row.incomingLetter.subject,
    },
    cell: ({ row }) => row.original.incomingLetter.subject,
  },
  {
    id: 'senderName',
    header: 'Pengirim',
    enableSorting: false,
    meta: {
      mobileLabel: 'Pengirim',
      mobileValue: (row) => row.incomingLetter.senderName,
    },
    cell: ({ row }) => row.original.incomingLetter.senderName,
  },
  {
    id: 'urgency',
    header: 'Sifat',
    enableSorting: false,
    meta: {
      align: 'center',
      mobileLabel: 'Sifat',
      mobileValue: (row) => INCOMING_URGENCY_LABELS[row.incomingLetter.urgency],
    },
    cell: ({ row }) =>
      h(
        Badge,
        {
          variant:
            INCOMING_URGENCY_VARIANTS[row.original.incomingLetter.urgency],
        },
        () => INCOMING_URGENCY_LABELS[row.original.incomingLetter.urgency],
      ),
  },
  {
    accessorKey: 'instruction',
    header: 'Instruksi',
    enableSorting: false,
    meta: {
      truncate: true,
      title: (row) => row.instruction,
      mobileLabel: 'Instruksi',
    },
    cell: ({ row }) => row.original.instruction,
  },
  {
    accessorKey: 'dueDate',
    header: 'Tenggat',
    enableSorting: false,
    meta: {
      mobileLabel: 'Tenggat',
      mobileValue: (row) =>
        row.dueDate ? formatGregorianDate(row.dueDate) : '-',
    },
    cell: ({ row }) =>
      row.original.dueDate ? formatGregorianDate(row.original.dueDate) : '-',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    enableSorting: false,
    meta: {
      align: 'center',
      mobileLabel: 'Status',
      mobileValue: (row) => DISPOSITION_STATUS_LABELS[row.status],
    },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: DISPOSITION_STATUS_VARIANTS[row.original.status] },
        () => DISPOSITION_STATUS_LABELS[row.original.status],
      ),
  },
  {
    accessorKey: 'completionNote',
    header: 'Catatan',
    enableSorting: false,
    meta: {
      truncate: true,
      title: (row) => row.completionNote ?? '-',
      mobileLabel: 'Catatan',
      mobileValue: (row) => row.completionNote ?? '-',
    },
    cell: ({ row }) => row.original.completionNote || '-',
  },
  {
    accessorKey: 'completedAt',
    header: 'Selesai',
    enableSorting: false,
    meta: {
      mobileLabel: 'Selesai',
      mobileValue: (row) =>
        row.completedAt ? formatGregorianDate(row.completedAt) : '-',
    },
    cell: ({ row }) =>
      row.original.completedAt
        ? formatGregorianDate(row.original.completedAt)
        : '-',
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        'data-testid': 'my-disposition-actions-cell',
        'data-disposition-id': row.original.id,
        viewLabel: 'Detail',
        editLabel: 'Ubah Status',
        hideEdit: !canUpdateOwn.value,
        hideDelete: true,
        items: buildRowItems(row.original),
        onView: () => openDetail(row.original),
        onEdit: () => openStatusDialog(row.original),
      }),
  },
])

const STATUS_OPTIONS = Object.entries(DISPOSITION_STATUS_LABELS) as [
  DispositionStatus,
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
      <AlertTitle>Gagal memuat daftar disposisi</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil data disposisi Anda.</span>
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
      :data="dispositions"
      :total-items="meta.total"
      :page="page"
      :page-size="pageSize"
      :sort="null"
      :is-loading="isLoading"
      :row-clickable="() => true"
      item-label="disposisi"
      @update:page="setPage"
      @update:page-size="setPageSize"
      @row-click="openDetail"
    >
      <template #filters>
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

      <template #header-right>
        <SearchInput
          :model-value="search"
          class="sm:w-48"
          label="Cari perihal, pengirim, atau instruksi"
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
          label="Cari perihal, pengirim, atau instruksi"
          @update:model-value="(val) => setSearch(val ?? '')"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            activeFiltersCount || search
              ? 'Tidak ada disposisi yang sesuai dengan filter.'
              : 'Belum ada disposisi yang ditugaskan kepada Anda.'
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
          <DialogTitle>Filter Disposisi Saya</DialogTitle>
          <DialogDescription>
            Saring daftar disposisi berdasarkan status tindak lanjut.
          </DialogDescription>
        </DialogHeader>
        <DialogBody class="space-y-3">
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

    <MyDispositionDetailDialog
      :open="detailDialogOpen"
      :disposition="detailTarget"
      :can-update-own="canUpdateOwn"
      :scan-url="scanUrl"
      :scan-loading="scanLoading"
      :scan-error="Boolean(scanError)"
      @update:open="handleDetailDialogToggle"
      @reload-scan="() => void reloadScan()"
      @download="(item) => void downloadIncomingFile(item)"
      @update-status="openStatusFromDetail"
    />

    <DispositionStatusDialog
      v-model:open="statusDialogOpen"
      :disposition="statusTarget"
      :submitting="updateStatusMutation.isPending.value"
      :error-message="statusError"
      @submit="handleUpdateStatus"
    />
  </div>
</template>
