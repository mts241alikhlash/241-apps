<script setup lang="ts">
import { computed, h, ref, useId } from 'vue'
import { Power } from '@lucide/vue'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { ACCOUNT_TYPE_LABELS, NORMAL_BALANCE_LABELS } from '../../shared/config'
import type { AccountItem, TableColumn } from '../../shared/types'

const props = defineProps<{
  accounts: AccountItem[]
  isLoading: boolean
  isError: boolean
  deleteAccount: (account: AccountItem) => Promise<unknown>
}>()

const emit = defineEmits<{
  edit: [account: AccountItem]
  toggleStatus: [account: AccountItem]
  retry: []
}>()

const typeFilter = ref<'ALL' | AccountItem['type']>('ALL')
const normalBalanceFilter = ref<'ALL' | AccountItem['normalBalance']>('ALL')
const kindFilter = ref<'ALL' | 'POSTING' | 'HEADER'>('ALL')
const statusFilter = ref<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')
const search = ref('')
const typeFieldId = useId()
const balanceFieldId = useId()
const kindFieldId = useId()
const statusFieldId = useId()
const mobileTypeFieldId = useId()
const mobileBalanceFieldId = useId()
const mobileKindFieldId = useId()
const mobileStatusFieldId = useId()

const filteredAccounts = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase('id')
  return props.accounts.filter((acc) => {
    if (typeFilter.value !== 'ALL' && acc.type !== typeFilter.value) {
      return false
    }
    if (
      normalBalanceFilter.value !== 'ALL' &&
      acc.normalBalance !== normalBalanceFilter.value
    ) {
      return false
    }
    if (kindFilter.value === 'POSTING' && !acc.isPosting) {
      return false
    }
    if (kindFilter.value === 'HEADER' && acc.isPosting) {
      return false
    }
    if (statusFilter.value === 'ACTIVE' && !acc.isActive) {
      return false
    }
    if (statusFilter.value === 'INACTIVE' && acc.isActive) {
      return false
    }
    if (!keyword) return true
    return (
      acc.code.toLocaleLowerCase('id').includes(keyword) ||
      acc.name.toLocaleLowerCase('id').includes(keyword)
    )
  })
})

const columns = computed<TableColumn<AccountItem>[]>(() => [
  {
    accessorKey: 'code',
    header: 'Kode',
    meta: {
      align: 'left',
      mobileLabel: 'Kode',
    },
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums font-medium' }, row.original.code),
  },
  {
    accessorKey: 'name',
    header: 'Nama Akun',
    meta: {
      strong: true,
      mobile: 'title',
    },
  },
  {
    accessorKey: 'type',
    header: 'Tipe',
    meta: {
      align: 'center',
      mobileLabel: 'Tipe',
      mobileValue: (row: AccountItem) => ACCOUNT_TYPE_LABELS[row.type],
    },
    cell: ({ row }) => ACCOUNT_TYPE_LABELS[row.original.type],
  },
  {
    accessorKey: 'normalBalance',
    header: 'Saldo Normal',
    meta: {
      align: 'center',
      mobileLabel: 'Saldo Normal',
      mobileValue: (row: AccountItem) =>
        NORMAL_BALANCE_LABELS[row.normalBalance],
    },
    cell: ({ row }) => NORMAL_BALANCE_LABELS[row.original.normalBalance],
  },
  {
    accessorKey: 'isPosting',
    header: 'Jenis',
    meta: {
      align: 'center',
      mobileLabel: 'Jenis',
      mobileValue: (row: AccountItem) => (row.isPosting ? 'Posting' : 'Header'),
    },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.original.isPosting ? 'info' : 'secondary' },
        () => (row.original.isPosting ? 'Posting' : 'Header'),
      ),
  },
  {
    accessorKey: 'isActive',
    header: 'Status',
    meta: {
      align: 'center',
      mobileLabel: 'Status',
      mobileValue: (row: AccountItem) => (row.isActive ? 'Aktif' : 'Nonaktif'),
    },
    cell: ({ row }) =>
      h(
        Badge,
        { variant: row.original.isActive ? 'success' : 'secondary' },
        () => (row.original.isActive ? 'Aktif' : 'Nonaktif'),
      ),
  },
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) =>
      h(ActionCell, {
        'data-coa-code': row.original.code,
        editLabel: 'Ubah',
        deleteLabel: 'Hapus',
        deleteTitle: `Hapus Akun ${row.original.code}?`,
        deleteDescription:
          'Akun yang memiliki turunan, akun kas, kategori, atau jurnal tidak dapat dihapus.',
        hideDelete: row.original.isSystem,
        items: row.original.isSystem
          ? []
          : [
              {
                label: row.original.isActive ? 'Nonaktifkan' : 'Aktifkan',
                icon: Power,
                onClick: () => emit('toggleStatus', row.original),
              },
            ],
        onEdit: () => emit('edit', row.original),
        onDelete: async ({
          closeAlert,
          setLoading,
        }: {
          closeAlert: () => void
          setLoading: (state: boolean) => void
        }) => {
          setLoading(true)
          try {
            await props.deleteAccount(row.original)
            setLoading(false)
            closeAlert()
          } catch {
            setLoading(false)
          }
        },
      }),
  },
])
</script>

<template>
  <div class="space-y-4">
    <Alert
      v-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat bagan akun</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Daftar akun COA gagal dimuat.</span>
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
      :data="filteredAccounts"
      :is-loading="isLoading"
      :page-size="25"
      item-label="akun COA"
    >
      <template #filters>
        <FloatingLabelField
          label="Tipe"
          :for="typeFieldId"
          class="w-fit min-w-32"
          floating
        >
          <Select v-model="typeFilter">
            <SelectTrigger
              :id="typeFieldId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem
                v-for="(label, key) in ACCOUNT_TYPE_LABELS"
                :key="key"
                :value="key"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Saldo Normal"
          :for="balanceFieldId"
          class="w-fit min-w-32"
          floating
        >
          <Select v-model="normalBalanceFilter">
            <SelectTrigger
              :id="balanceFieldId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem
                v-for="(label, key) in NORMAL_BALANCE_LABELS"
                :key="key"
                :value="key"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Jenis"
          :for="kindFieldId"
          class="w-fit min-w-28"
          floating
        >
          <Select v-model="kindFilter">
            <SelectTrigger
              :id="kindFieldId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem value="POSTING">Posting</SelectItem>
              <SelectItem value="HEADER">Header</SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Status"
          :for="statusFieldId"
          class="w-fit min-w-28"
          floating
        >
          <Select v-model="statusFilter">
            <SelectTrigger
              :id="statusFieldId"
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

      <template #header-right>
        <SearchInput
          v-model="search"
          class="sm:w-44"
          label="Cari kode atau nama akun"
        />
      </template>

      <template #mobile-filter>
        <FloatingLabelField
          label="Tipe"
          :for="mobileTypeFieldId"
          class="w-fit min-w-28"
          data-testid="coa-mobile-type-filter"
          floating
        >
          <Select v-model="typeFilter">
            <SelectTrigger
              :id="mobileTypeFieldId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem
                v-for="(label, key) in ACCOUNT_TYPE_LABELS"
                :key="key"
                :value="key"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Saldo Normal"
          :for="mobileBalanceFieldId"
          class="w-fit min-w-28"
          floating
        >
          <Select v-model="normalBalanceFilter">
            <SelectTrigger
              :id="mobileBalanceFieldId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem
                v-for="(label, key) in NORMAL_BALANCE_LABELS"
                :key="key"
                :value="key"
              >
                {{ label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Jenis"
          :for="mobileKindFieldId"
          class="w-fit min-w-24"
          floating
        >
          <Select v-model="kindFilter">
            <SelectTrigger
              :id="mobileKindFieldId"
              class="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua</SelectItem>
              <SelectItem value="POSTING">Posting</SelectItem>
              <SelectItem value="HEADER">Header</SelectItem>
            </SelectContent>
          </Select>
        </FloatingLabelField>

        <FloatingLabelField
          label="Status"
          :for="mobileStatusFieldId"
          class="w-fit min-w-24"
          floating
        >
          <Select v-model="statusFilter">
            <SelectTrigger
              :id="mobileStatusFieldId"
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

      <template #mobile-toolbar>
        <SearchInput
          v-model="search"
          class="w-full"
          label="Cari kode atau nama akun"
        />
      </template>

      <template #empty>
        <DataTableEmpty
          message="Tidak ada akun COA yang sesuai dengan pencarian."
        />
      </template>
    </DataTable>
  </div>
</template>
