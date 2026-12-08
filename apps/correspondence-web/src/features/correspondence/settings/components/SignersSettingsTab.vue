<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Plus, Power, Star } from '@lucide/vue'
import {
  ActionCell,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import { runDeleteAction } from '@/shared/api/rowDelete'
import type { TableColumn } from '@/shared/types/table'
import type { CorrespondenceSigner } from '../services/settingsService'

const props = defineProps<{
  signers: CorrespondenceSigner[]
  isLoading: boolean
  isError: boolean
  canManage: boolean
  deleteSigner: (signer: CorrespondenceSigner) => Promise<unknown>
}>()

const emit = defineEmits<{
  add: []
  edit: [signer: CorrespondenceSigner]
  setDefault: [signer: CorrespondenceSigner]
  toggleActive: [signer: CorrespondenceSigner]
  retry: []
}>()

const search = ref('')

const filteredSigners = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  if (!keyword) return props.signers
  return props.signers.filter(
    (item) =>
      item.name.toLocaleLowerCase('id').includes(keyword) ||
      item.title.toLocaleLowerCase('id').includes(keyword) ||
      (item.nip ?? '').toLocaleLowerCase('id').includes(keyword),
  )
})

const columns = computed<TableColumn<CorrespondenceSigner>[]>(() => {
  const base: TableColumn<CorrespondenceSigner>[] = [
    {
      accessorKey: 'name',
      header: 'Nama Penandatangan',
      meta: {
        strong: true,
        mobile: 'title',
      },
      cell: ({ row }) =>
        h('div', { class: 'flex flex-wrap items-center gap-2' }, [
          h('span', row.original.name),
          row.original.isDefault
            ? h(Badge, { variant: 'info' }, () => 'Default')
            : null,
        ]),
    },
    {
      accessorKey: 'title',
      header: 'Jabatan Tampil',
      meta: {
        mobileLabel: 'Jabatan',
      },
    },
    {
      accessorKey: 'nip',
      header: 'NIP',
      meta: {
        mobileLabel: 'NIP',
        mobileValue: (row: CorrespondenceSigner) => row.nip || '-',
      },
      cell: ({ row }) =>
        h('span', { class: 'tabular-nums' }, row.original.nip || '-'),
    },
    {
      accessorFn: (row) => (row.signatureStorageKey ? 1 : 0),
      id: 'signature',
      header: 'Gambar TTD',
      meta: {
        align: 'center',
        mobileLabel: 'Gambar TTD',
        mobileValue: (row: CorrespondenceSigner) =>
          row.signatureStorageKey ? 'Tersedia' : 'Belum Ada',
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant: row.original.signatureStorageKey ? 'success' : 'secondary',
          },
          () => (row.original.signatureStorageKey ? 'Tersedia' : 'Belum Ada'),
        ),
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: (row: CorrespondenceSigner) =>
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
      cell: ({ row }) => {
        const items: {
          label: string
          icon: typeof Star
          onClick: () => void
        }[] = []
        if (!row.original.isDefault && row.original.isActive) {
          items.push({
            label: 'Jadikan Default',
            icon: Star,
            onClick: () => emit('setDefault', row.original),
          })
        }
        items.push({
          label: row.original.isActive ? 'Nonaktifkan' : 'Aktifkan',
          icon: Power,
          onClick: () => emit('toggleActive', row.original),
        })

        return h(ActionCell, {
          'data-testid': 'signer-actions-cell',
          'data-signer-id': row.original.id,
          editLabel: 'Ubah',
          deleteLabel: 'Hapus',
          deleteTitle: `Hapus Penandatangan ${row.original.name}?`,
          deleteDescription:
            'Penandatangan yang dihapus tidak akan muncul untuk surat baru, tetapi arsip surat lama tetap utuh.',
          items,
          onEdit: () => emit('edit', row.original),
          onDelete: (payload: {
            closeAlert: () => void
            setLoading: (state: boolean) => void
          }) =>
            runDeleteAction(payload, () => props.deleteSigner(row.original)),
        })
      },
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
      <AlertTitle>Gagal memuat daftar penandatangan</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Terjadi gangguan saat mengambil data penandatangan.</span>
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
      :data="filteredSigners"
      :is-loading="isLoading"
      hide-pagination
      item-label="penandatangan"
    >
      <template
        v-if="canManage"
        #header-left
      >
        <Button
          type="button"
          data-testid="add-signer-button"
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
          label="Cari nama atau jabatan"
        />
      </template>

      <template #mobile-toolbar>
        <SearchInput
          v-model="search"
          class="w-full"
          label="Cari nama atau jabatan"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          :message="
            search
              ? 'Tidak ada penandatangan yang sesuai dengan pencarian.'
              : 'Belum ada penandatangan yang terdaftar.'
          "
        />
      </template>
    </DataTable>
  </div>
</template>
